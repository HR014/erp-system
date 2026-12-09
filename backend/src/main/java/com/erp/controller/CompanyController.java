package com.erp.controller;

import com.erp.dto.CompanyDto;
import com.erp.dto.CompanyProfile;
import com.erp.service.AuthService;
import com.erp.service.CompanyService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/companies")
public class CompanyController {

    private final CompanyService companyService;

    private final AuthService authService;

    public CompanyController(CompanyService companyService, AuthService authService) {
        this.companyService = companyService;
        this.authService = authService;
    }

    @GetMapping("/active")
    public List<CompanyDto> getActiveCompanies() {
        return companyService.getActiveCompanies();
    }

    @GetMapping("/by-code/{code}")
    public ResponseEntity<CompanyDto> getByCode(@PathVariable String code) {
        return companyService.getByCode(code)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/registered")
    public List<CompanyService.RegisteredCompany> getRegisteredCompanies(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        authService.requireOwner(authorization);
        return companyService.getRegisteredCompanies();
    }

    @GetMapping("/registered/{id}")
    public CompanyService.RegisteredCompanyDetails getRegisteredCompany(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable Long id) {
        authService.requireOwner(authorization);
        return companyService.getRegisteredCompany(id);
    }

    @PostMapping("/registered")
    public ResponseEntity<CompanyService.RegisteredCompanyDetails> addRegisteredCompany(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody CompanyService.OwnerCompanyRegistration input) {
        authService.requireOwner(authorization);
        return ResponseEntity.status(HttpStatus.CREATED).body(companyService.addRegisteredCompany(input));
    }

    @PutMapping("/registered/{id}")
    public CompanyService.RegisteredCompanyDetails updateRegisteredCompany(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable Long id, @RequestBody CompanyProfile input) {
        authService.requireOwner(authorization);
        return companyService.updateRegisteredCompany(id, input);
    }

    @PutMapping("/registered/{id}/verification")
    public CompanyService.RegisteredCompanyDetails verifyRegisteredCompany(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable Long id, @RequestBody CompanyProfile reviewedProfile) {
        authService.requireOwner(authorization);
        return companyService.verifyRegisteredCompany(id, reviewedProfile);
    }

    public record AccessChange(Boolean active) {}

    @PutMapping("/registered/{id}/access")
    public CompanyService.RegisteredCompany setCompanyAccess(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable Long id, @RequestBody AccessChange input) {
        authService.requireOwner(authorization);
        if (input.active() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Set whether access is enabled.");
        }
        CompanyService.RegisteredCompany updated = companyService.setErpAccess(id, input.active());
        if (!updated.active()) authService.revokeCompanySessions(id);
        return updated;
    }

    @GetMapping("/profile")
    public CompanyProfile getProfile(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return companyService.getProfile(authService.requireAdmin(authorization));
    }

    @GetMapping("/quotation-profile")
    public CompanyProfile getQuotationProfile(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return CompanyProfile.from(authService.requireSession(authorization).getCompany());
    }

    @PutMapping("/profile")
    public CompanyProfile updateProfile(@RequestHeader(value = "Authorization", required = false) String authorization,
                                        @RequestBody CompanyProfile input) {
        return companyService.updateProfile(authService.requireAdmin(authorization), input);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> profileError(ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode()).body(Map.of("message", ex.getReason()));
    }

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> registerCompany(@RequestBody Map<String, Object> body) {
        Map<String, Object> res = companyService.registerCompany(body);
        if (!Boolean.TRUE.equals(res.get("success"))) {
            return ResponseEntity.badRequest().body(res);
        }
        return ResponseEntity.ok(res);
    }
}
