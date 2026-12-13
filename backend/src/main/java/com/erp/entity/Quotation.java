package com.erp.entity;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "quotations")
public class Quotation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String quoteNumber;

    private LocalDate quoteDate;

    private Integer validityDays = 30;

    @ManyToOne
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    // Reference to Lead in Malgudi BI Hub
    private String leadRef;
    private String customerName;
    private String contactPerson;
    private String customerLocation;
    @Column(columnDefinition = "TEXT")
    private String customerAddress;
    private String customerState;
    private String customerEmail;
    private String customerPhone;

    // Product & Subject
    private String quotationCategory = "SALES"; // SALES or SERVICE
    private String productType;
    private String subject;

    // JSON string holding product-specific technical specs (SWL, Span, HOL, Duty Class, Speeds, etc.)
    @Column(columnDefinition = "LONGTEXT")
    private String technicalSpecsJson;

    // Commercials
    private Double subtotal = 0.0;
    private Double discountPercent = 0.0;
    private Double discountAmount = 0.0;
    private Double markupPercent = 0.0;
    private Double packingForwarding = 0.0;
    private Double gstRate = 18.0;
    private String gstType = "IGST"; // CGST+SGST or IGST
    private Double gstAmount = 0.0;
    private Double grandTotal = 0.0;

    // Scope & Terms
    @Column(columnDefinition = "TEXT")
    private String supplierScope;

    @Column(columnDefinition = "TEXT")
    private String customerScope;

    @Column(columnDefinition = "TEXT")
    private String commercialTerms;

    private String status = "DRAFT"; // DRAFT, SENT, ACCEPTED, REJECTED

    private String createdBy;

    private LocalDateTime createdAt = LocalDateTime.now();

    @OneToMany(mappedBy = "quotation", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    private List<QuotationItem> items = new ArrayList<>();

    public Quotation() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getQuoteNumber() {
        return quoteNumber;
    }

    public void setQuoteNumber(String quoteNumber) {
        this.quoteNumber = quoteNumber;
    }

    public LocalDate getQuoteDate() {
        return quoteDate;
    }

    public void setQuoteDate(LocalDate quoteDate) {
        this.quoteDate = quoteDate;
    }

    public Integer getValidityDays() {
        return validityDays;
    }

    public void setValidityDays(Integer validityDays) {
        this.validityDays = validityDays;
    }

    public Company getCompany() {
        return company;
    }

    public void setCompany(Company company) {
        this.company = company;
    }

    public String getLeadRef() {
        return leadRef;
    }

    public void setLeadRef(String leadRef) {
        this.leadRef = leadRef;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getContactPerson() {
        return contactPerson;
    }

    public void setContactPerson(String contactPerson) {
        this.contactPerson = contactPerson;
    }

    public String getCustomerLocation() {
        return customerLocation;
    }

    public void setCustomerLocation(String customerLocation) {
        this.customerLocation = customerLocation;
    }

    public String getCustomerAddress() {
        return customerAddress;
    }

    public void setCustomerAddress(String customerAddress) {
        this.customerAddress = customerAddress;
    }

    public String getCustomerState() {
        return customerState;
    }

    public void setCustomerState(String customerState) {
        this.customerState = customerState;
    }

    public String getCustomerEmail() {
        return customerEmail;
    }

    public void setCustomerEmail(String customerEmail) {
        this.customerEmail = customerEmail;
    }

    public String getCustomerPhone() {
        return customerPhone;
    }

    public void setCustomerPhone(String customerPhone) {
        this.customerPhone = customerPhone;
    }

    public String getProductType() {
        return productType;
    }

    public void setProductType(String productType) {
        this.productType = productType;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public String getTechnicalSpecsJson() {
        return technicalSpecsJson;
    }

    public void setTechnicalSpecsJson(String technicalSpecsJson) {
        this.technicalSpecsJson = technicalSpecsJson;
    }

    public Double getSubtotal() {
        return subtotal;
    }

    public void setSubtotal(Double subtotal) {
        this.subtotal = subtotal;
    }

    public Double getPackingForwarding() {
        return packingForwarding;
    }

    public void setPackingForwarding(Double packingForwarding) {
        this.packingForwarding = packingForwarding;
    }

    public Double getGstRate() {
        return gstRate;
    }

    public void setGstRate(Double gstRate) {
        this.gstRate = gstRate;
    }

    public String getGstType() {
        return gstType;
    }

    public void setGstType(String gstType) {
        this.gstType = gstType;
    }

    public Double getGstAmount() {
        return gstAmount;
    }

    public void setGstAmount(Double gstAmount) {
        this.gstAmount = gstAmount;
    }

    public Double getGrandTotal() {
        return grandTotal;
    }

    public void setGrandTotal(Double grandTotal) {
        this.grandTotal = grandTotal;
    }

    public String getSupplierScope() {
        return supplierScope;
    }

    public void setSupplierScope(String supplierScope) {
        this.supplierScope = supplierScope;
    }

    public String getCustomerScope() {
        return customerScope;
    }

    public void setCustomerScope(String customerScope) {
        this.customerScope = customerScope;
    }

    public String getCommercialTerms() {
        return commercialTerms;
    }

    public void setCommercialTerms(String commercialTerms) {
        this.commercialTerms = commercialTerms;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(String createdBy) {
        this.createdBy = createdBy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public List<QuotationItem> getItems() {
        return items;
    }

    public void setItems(List<QuotationItem> items) {
        this.items = items;
    }

    public String getQuotationCategory() {
        return quotationCategory;
    }

    public void setQuotationCategory(String quotationCategory) {
        this.quotationCategory = quotationCategory;
    }

    public Double getDiscountPercent() {
        return discountPercent;
    }

    public void setDiscountPercent(Double discountPercent) {
        this.discountPercent = discountPercent;
    }

    public Double getDiscountAmount() {
        return discountAmount;
    }

    public void setDiscountAmount(Double discountAmount) {
        this.discountAmount = discountAmount;
    }

    public Double getMarkupPercent() {
        return markupPercent;
    }

    public void setMarkupPercent(Double markupPercent) {
        this.markupPercent = markupPercent;
    }
}
