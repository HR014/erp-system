package com.erp.dto;

import java.util.ArrayList;
import java.util.List;

public class QuotationRequest {
    private Long companyId;
    private String quoteNumber;
    private String leadRef;
    private String customerName;
    private String contactPerson;
    private String customerLocation;
    private String customerAddress;
    private String customerState;
    private String customerEmail;
    private String customerPhone;
    private String quotationCategory = "SALES";
    private String productType;
    private String subject;
    private String technicalSpecsJson;
    private Integer validityDays = 30;
    private Double discountPercent = 0.0;
    private Double discountAmount = 0.0;
    private Double markupPercent = 0.0;
    private Double packingForwarding = 0.0;
    private Double gstRate = 18.0;
    private String gstType;
    private String supplierScope;
    private String customerScope;
    private String commercialTerms;
    private String status = "DRAFT";
    private String createdBy;
    private List<QuotationItemDto> items = new ArrayList<>();

    public static class QuotationItemDto {
        private String itemName;
        private String description;
        private Integer quantity = 1;
        private String unit = "Nos";
        private Double unitPrice = 0.0;

        public String getItemName() { return itemName; }
        public void setItemName(String itemName) { this.itemName = itemName; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        public Integer getQuantity() { return quantity; }
        public void setQuantity(Integer quantity) { this.quantity = quantity; }
        public String getUnit() { return unit; }
        public void setUnit(String unit) { this.unit = unit; }
        public Double getUnitPrice() { return unitPrice; }
        public void setUnitPrice(Double unitPrice) { this.unitPrice = unitPrice; }
    }

    public Long getCompanyId() { return companyId; }
    public void setCompanyId(Long companyId) { this.companyId = companyId; }
    public String getQuoteNumber() { return quoteNumber; }
    public void setQuoteNumber(String quoteNumber) { this.quoteNumber = quoteNumber; }
    public String getLeadRef() { return leadRef; }
    public void setLeadRef(String leadRef) { this.leadRef = leadRef; }
    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }
    public String getContactPerson() { return contactPerson; }
    public void setContactPerson(String contactPerson) { this.contactPerson = contactPerson; }
    public String getCustomerLocation() { return customerLocation; }
    public void setCustomerLocation(String customerLocation) { this.customerLocation = customerLocation; }
    public String getCustomerAddress() { return customerAddress; }
    public void setCustomerAddress(String customerAddress) { this.customerAddress = customerAddress; }
    public String getCustomerState() { return customerState; }
    public void setCustomerState(String customerState) { this.customerState = customerState; }
    public String getCustomerEmail() { return customerEmail; }
    public void setCustomerEmail(String customerEmail) { this.customerEmail = customerEmail; }
    public String getCustomerPhone() { return customerPhone; }
    public void setCustomerPhone(String customerPhone) { this.customerPhone = customerPhone; }
    public String getProductType() { return productType; }
    public void setProductType(String productType) { this.productType = productType; }
    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }
    public String getTechnicalSpecsJson() { return technicalSpecsJson; }
    public void setTechnicalSpecsJson(String technicalSpecsJson) { this.technicalSpecsJson = technicalSpecsJson; }
    public Integer getValidityDays() { return validityDays; }
    public void setValidityDays(Integer validityDays) { this.validityDays = validityDays; }
    public Double getPackingForwarding() { return packingForwarding; }
    public void setPackingForwarding(Double packingForwarding) { this.packingForwarding = packingForwarding; }
    public Double getGstRate() { return gstRate; }
    public void setGstRate(Double gstRate) { this.gstRate = gstRate; }
    public String getGstType() { return gstType; }
    public void setGstType(String gstType) { this.gstType = gstType; }
    public String getSupplierScope() { return supplierScope; }
    public void setSupplierScope(String supplierScope) { this.supplierScope = supplierScope; }
    public String getCustomerScope() { return customerScope; }
    public void setCustomerScope(String customerScope) { this.customerScope = customerScope; }
    public String getCommercialTerms() { return commercialTerms; }
    public void setCommercialTerms(String commercialTerms) { this.commercialTerms = commercialTerms; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }
    public List<QuotationItemDto> getItems() { return items; }
    public void setItems(List<QuotationItemDto> items) { this.items = items; }
    public String getQuotationCategory() { return quotationCategory; }
    public void setQuotationCategory(String quotationCategory) { this.quotationCategory = quotationCategory; }
    public Double getDiscountPercent() { return discountPercent; }
    public void setDiscountPercent(Double discountPercent) { this.discountPercent = discountPercent; }
    public Double getDiscountAmount() { return discountAmount; }
    public void setDiscountAmount(Double discountAmount) { this.discountAmount = discountAmount; }
    public Double getMarkupPercent() { return markupPercent; }
    public void setMarkupPercent(Double markupPercent) { this.markupPercent = markupPercent; }
}
