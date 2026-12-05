package com.erp.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "rate_sheets")
public class RateSheet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String moduleKey; // e.g. EOT_SHARED, JIB_CRANE, GANTRY_CRANE, UNDERSLUNG, HOIST, LCS_CRANE

    @Column(columnDefinition = "LONGTEXT")
    private String ratesJson;

    private String updatedBy;

    private LocalDateTime updatedAt = LocalDateTime.now();

    public RateSheet() {
    }

    public RateSheet(String moduleKey, String ratesJson, String updatedBy) {
        this.moduleKey = moduleKey;
        this.ratesJson = ratesJson;
        this.updatedBy = updatedBy;
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getModuleKey() { return moduleKey; }
    public void setModuleKey(String moduleKey) { this.moduleKey = moduleKey; }
    public String getRatesJson() { return ratesJson; }
    public void setRatesJson(String ratesJson) { this.ratesJson = ratesJson; }
    public String getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(String updatedBy) { this.updatedBy = updatedBy; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
