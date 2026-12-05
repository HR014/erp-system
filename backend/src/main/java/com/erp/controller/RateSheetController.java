package com.erp.controller;

import com.erp.entity.RateSheet;
import com.erp.repository.RateSheetRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/rates")
public class RateSheetController {

    private final RateSheetRepository rateSheetRepository;

    public RateSheetController(RateSheetRepository rateSheetRepository) {
        this.rateSheetRepository = rateSheetRepository;
    }

    @GetMapping
    public List<RateSheet> getAllRates() {
        return rateSheetRepository.findAll();
    }

    @PutMapping("/{moduleKey}")
    public ResponseEntity<RateSheet> saveRateSheet(
            @PathVariable String moduleKey,
            @RequestBody Map<String, String> body) {
        String ratesJson = body.get("ratesJson");
        String updatedBy = body.getOrDefault("updatedBy", "Admin");

        RateSheet sheet = rateSheetRepository.findByModuleKey(moduleKey)
                .orElse(new RateSheet(moduleKey, ratesJson, updatedBy));
        sheet.setRatesJson(ratesJson);
        sheet.setUpdatedBy(updatedBy);
        sheet.setUpdatedAt(LocalDateTime.now());

        return ResponseEntity.ok(rateSheetRepository.save(sheet));
    }
}
