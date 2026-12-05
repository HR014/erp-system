package com.erp.controller;

import com.erp.dto.QuotationRequest;
import com.erp.entity.Quotation;
import com.erp.service.QuotationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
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

    public QuotationController(QuotationService quotationService) {
        this.quotationService = quotationService;
    }

    @GetMapping
    public List<Quotation> listByCompany(@RequestParam(required = false) Long companyId) {
        if (companyId == null) {
            return quotationService.getAllQuotations();
        }
        return quotationService.getQuotationsByCompany(companyId);
    }

    @GetMapping("/{id}")
    public Quotation getOne(@PathVariable Long id) {
        return quotationService.getQuotationById(id);
    }

    @PostMapping
    public ResponseEntity<Quotation> create(@RequestBody QuotationRequest request) {
        Quotation saved = quotationService.createQuotation(request);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, @RequestParam Long companyId) {
        quotationService.deleteQuotation(id, companyId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<Quotation> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String status = body.getOrDefault("status", "SENT");
        return ResponseEntity.ok(quotationService.updateStatus(id, status));
    }

    @PostMapping("/open-outlook-draft")
    public ResponseEntity<Map<String, String>> openOutlookDraft(@RequestBody Map<String, String> payload) {
        try {
            String to = payload.getOrDefault("to", "");
            String cc = payload.getOrDefault("cc", "");
            String bcc = payload.getOrDefault("bcc", "");
            String subject = payload.getOrDefault("subject", "Quotation");
            String htmlBody = payload.getOrDefault("htmlBody", "");
            String rawName = payload.getOrDefault("fileName", "Quotation.pdf").replaceAll("[^a-zA-Z0-9._-]", "_");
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

            String psEscape = ""; // helper inline below
            String script = ""
                + "$outlook = New-Object -ComObject Outlook.Application\r\n"
                + "$mail = $outlook.CreateItem(0)\r\n"
                + "$mail.To = '" + to.replace("'", "''") + "'\r\n"
                + "$mail.CC = '" + cc.replace("'", "''") + "'\r\n"
                + "$mail.BCC = '" + bcc.replace("'", "''") + "'\r\n"
                + "$mail.Subject = '" + subject.replace("'", "''") + "'\r\n"
                + "$mail.HTMLBody = Get-Content -Raw -Encoding UTF8 '" + htmlPath.toAbsolutePath().toString().replace("'", "''") + "'\r\n"
                + "$mail.Attachments.Add('" + pdfPath.toAbsolutePath().toString().replace("'", "''") + "') | Out-Null\r\n"
                + "$mail.Display()\r\n";

            Path psPath = tempDir.resolve("malgudi_open_outlook.ps1");
            Files.writeString(psPath, script, StandardCharsets.UTF_8);

            ProcessBuilder pb = new ProcessBuilder(
                "powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", psPath.toAbsolutePath().toString()
            );
            Process proc = pb.start();
            int exit = proc.waitFor();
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
