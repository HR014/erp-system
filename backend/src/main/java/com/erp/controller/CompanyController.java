package com.erp.controller;

import com.erp.dto.CompanyDto;
import com.erp.service.CompanyService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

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
}
