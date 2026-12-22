package com.erp.controller;

import com.erp.dto.QuotationRequest;
import com.erp.entity.Quotation;
import com.erp.service.AuthService;
import com.erp.service.QuotationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Base64;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/quotations")
public class QuotationController {

    private final QuotationService quotationService;
    private final AuthService authService;

    public QuotationController(QuotationService quotationService, AuthService authService) {
        this.quotationService = quotationService;
        this.authService = authService;
    }

    private Long companyId(String authorization) {
        return authService.requireTenantSession(authorization).getCompany().getId();
    }

    @GetMapping
    public List<Quotation> listByCompany(@RequestHeader(value = "Authorization", required = false) String authorization) {
        var session = authService.requireTenantSession(authorization);
        return quotationService.getQuotationsForUser(session.getCompany().getId(), session.getRole());
    }

    @GetMapping("/{id}")
    public Quotation getOne(@PathVariable Long id,
                            @RequestHeader(value = "Authorization", required = false) String authorization) {
        var session = authService.requireTenantSession(authorization);
        Quotation q = quotationService.getQuotationById(id, session.getCompany().getId());
        if ("ROLE_SERVICE".equalsIgnoreCase(session.getRole()) && !quotationService.isServiceQuotation(q)) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN, "Service team can only view Service quotations.");
        }
        return q;
    }

    @PostMapping
    public ResponseEntity<Quotation> create(@RequestBody QuotationRequest request,
                                            @RequestHeader(value = "Authorization", required = false) String authorization) {
        var session = authService.requireTenantSession(authorization);
        request.setCompanyId(session.getCompany().getId());
        if ("ROLE_SERVICE".equalsIgnoreCase(session.getRole())) {
            request.setQuotationCategory("SERVICE");
        }
        return ResponseEntity.ok(quotationService.createQuotation(request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id,
                                       @RequestHeader(value = "Authorization", required = false) String authorization) {
        quotationService.deleteQuotation(id, companyId(authorization));
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<Quotation> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body,
                                                  @RequestHeader(value = "Authorization", required = false) String authorization) {
        String status = body.getOrDefault("status", "SENT");
        return ResponseEntity.ok(quotationService.updateStatus(id, companyId(authorization), status));
    }

    @PostMapping("/open-outlook-draft")
    public ResponseEntity<Map<String, String>> openOutlookDraft(@RequestBody Map<String, String> payload,
            @RequestHeader(value = "Authorization", required = false) String authorization,
            jakarta.servlet.http.HttpServletRequest httpRequest) {
        companyId(authorization);
        String remoteAddr = httpRequest != null ? httpRequest.getRemoteAddr() : "";
        boolean isLoopback = "127.0.0.1".equals(remoteAddr) || "0:0:0:0:0:0:0:1".equals(remoteAddr) || "::1".equals(remoteAddr);
        if (!isLoopback) {
            return ResponseEntity.badRequest().body(Map.of("message", "Remote PCs should open Outlook locally via mailto."));
        }
        try {
            String to = payload.getOrDefault("to", "");
            String cc = payload.getOrDefault("cc", "");
            String bcc = payload.getOrDefault("bcc", "");
            String subject = payload.getOrDefault("subject", "Quotation");
            String htmlBody = payload.getOrDefault("htmlBody", "");
            String rawName = payload.getOrDefault("fileName", "Quotation.pdf")
                    .replaceAll("[\\\\/:*?\"<>|\\r\\n\\t]+", "_")
                    .trim();
            if (rawName.isEmpty()) rawName = "Quotation.pdf";
            if (!rawName.toLowerCase().endsWith(".pdf")) rawName += ".pdf";

            String base64 = payload.getOrDefault("pdfBase64", "");
            int commaIdx = base64.indexOf(',');
            if (commaIdx >= 0) base64 = base64.substring(commaIdx + 1);
            byte[] pdfBytes = Base64.getDecoder().decode(base64);

            Path tempDir = Path.of(System.getProperty("java.io.tmpdir"));
            Path pdfPath = tempDir.resolve(rawName);
            Files.write(pdfPath, pdfBytes);

            Path htmlPath = tempDir.resolve("malgudi_mail_body.html");
            Files.writeString(htmlPath, htmlBody, StandardCharsets.UTF_8);

            // Also generate an RFC-822 draft (.eml with X-Unsent: 1) so Outlook opens cleanly even if COM automation is blocked
            String boundary = "----=_MalgudiPart_" + System.currentTimeMillis();
            String emlBase = rawName.replaceFirst("(?i)\\.pdf$", "") + ".eml";
            Path emlPath = tempDir.resolve(emlBase);
            StringBuilder eml = new StringBuilder();
            eml.append("X-Unsent: 1\r\n");
            if (!to.isBlank()) eml.append("To: ").append(to.replace(";", ",")).append("\r\n");
            if (!cc.isBlank()) eml.append("Cc: ").append(cc.replace(";", ",")).append("\r\n");
            if (!bcc.isBlank()) eml.append("Bcc: ").append(bcc.replace(";", ",")).append("\r\n");
            eml.append("Subject: ").append(subject.replaceAll("[\\r\\n]+", " ")).append("\r\n");
            eml.append("MIME-Version: 1.0\r\n");
            eml.append("Content-Type: multipart/mixed; boundary=\"").append(boundary).append("\"\r\n\r\n");
            eml.append("--").append(boundary).append("\r\n");
            eml.append("Content-Type: text/html; charset=\"UTF-8\"\r\n");
            eml.append("Content-Transfer-Encoding: base64\r\n\r\n");
            eml.append(Base64.getMimeEncoder(76, new byte[]{'\r', '\n'}).encodeToString(htmlBody.getBytes(StandardCharsets.UTF_8))).append("\r\n\r\n");
            eml.append("--").append(boundary).append("\r\n");
            eml.append("Content-Type: application/pdf; name=\"").append(rawName).append("\"\r\n");
            eml.append("Content-Transfer-Encoding: base64\r\n");
            eml.append("Content-Disposition: attachment; filename=\"").append(rawName).append("\"\r\n\r\n");
            eml.append(Base64.getMimeEncoder(76, new byte[]{'\r', '\n'}).encodeToString(pdfBytes)).append("\r\n\r\n");
            eml.append("--").append(boundary).append("--\r\n");
            Files.writeString(emlPath, eml.toString(), StandardCharsets.UTF_8);

            String script = ""
                + "$opened = $false\r\n"
                + "try {\r\n"
                + "  $outlook = New-Object -ComObject Outlook.Application\r\n"
                + "  $mail = $outlook.CreateItem(0)\r\n"
                + "  $mail.To = '" + to.replace("'", "''") + "'\r\n"
                + "  $mail.CC = '" + cc.replace("'", "''") + "'\r\n"
                + "  $mail.BCC = '" + bcc.replace("'", "''") + "'\r\n"
                + "  $mail.Subject = '" + subject.replace("'", "''") + "'\r\n"
                + "  $mail.HTMLBody = Get-Content -Raw -Encoding UTF8 '" + htmlPath.toAbsolutePath().toString().replace("'", "''") + "'\r\n"
                + "  $mail.Attachments.Add('" + pdfPath.toAbsolutePath().toString().replace("'", "''") + "') | Out-Null\r\n"
                + "  $mail.Display($false)\r\n"
                + "  try { $insp = $mail.GetInspector; if ($insp) { $insp.WindowState = 2; $insp.Activate() } } catch {}\r\n"
                + "  try {\r\n"
                + "    Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class WinFG { [DllImport(\"user32.dll\")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr h, int n); }' -ErrorAction SilentlyContinue\r\n"
                + "    Get-Process OUTLOOK -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | ForEach-Object { [WinFG]::ShowWindow($_.MainWindowHandle, 9) | Out-Null; [WinFG]::SetForegroundWindow($_.MainWindowHandle) | Out-Null }\r\n"
                + "  } catch {}\r\n"
                + "  $opened = $true\r\n"
                + "} catch {\r\n"
                + "  $opened = $false\r\n"
                + "}\r\n"
                + "if (-not $opened) {\r\n"
                + "  Start-Process -FilePath '" + emlPath.toAbsolutePath().toString().replace("'", "''") + "'\r\n"
                + "}\r\n";

            Path psPath = tempDir.resolve("malgudi_open_outlook.ps1");
            Files.writeString(psPath, script, StandardCharsets.UTF_8);

            ProcessBuilder pb = new ProcessBuilder(
                "powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", psPath.toAbsolutePath().toString()
            );
            Process proc = pb.start();
            boolean finished = proc.waitFor(25, java.util.concurrent.TimeUnit.SECONDS);
            if (!finished) {
                proc.destroyForcibly();
                new ProcessBuilder("cmd", "/c", "start", "", emlPath.toAbsolutePath().toString()).start();
                return ResponseEntity.ok(Map.of("status", "ok", "mode", "eml", "attachmentPath", pdfPath.toAbsolutePath().toString()));
            }
            int exit = proc.exitValue();
            if (exit != 0) {
                String err = new String(proc.getErrorStream().readAllBytes(), StandardCharsets.UTF_8);
                return ResponseEntity.internalServerError().body(Map.of("error", err));
            }
            return ResponseEntity.ok(Map.of("status", "ok", "attachmentPath", pdfPath.toAbsolutePath().toString()));
        } catch (Exception ex) {
            return ResponseEntity.internalServerError().body(Map.of("error", ex.getMessage() != null ? ex.getMessage() : "Outlook launch failed"));
        }
    }
}
