package com.erp.controller;

import com.erp.dto.CompanyDto;
import com.erp.service.CompanyService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/companies")
public class CompanyController {

    private final CompanyService companyService;

    public CompanyController(CompanyService companyService) {
        this.companyService = companyService;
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

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> registerCompany(@RequestBody Map<String, Object> body) {
        Map<String, Object> res = companyService.registerCompany(body);
        if (!Boolean.TRUE.equals(res.get("success"))) {
            return ResponseEntity.badRequest().body(res);
        }
        return ResponseEntity.ok(res);
    }
}
