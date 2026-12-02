package com.erp.controller;

import com.erp.dto.QuotationRequest;
import com.erp.entity.Quotation;
import com.erp.service.QuotationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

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
    public List<Quotation> listByCompany(@RequestParam Long companyId) {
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

    @PatchMapping("/{id}/status")
    public ResponseEntity<Quotation> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String status = body.getOrDefault("status", "SENT");
        return ResponseEntity.ok(quotationService.updateStatus(id, status));
    }
}
