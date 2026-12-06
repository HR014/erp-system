package com.erp.service;

import com.erp.dto.QuotationRequest;
import com.erp.entity.Company;
import com.erp.entity.Quotation;
import com.erp.entity.QuotationItem;
import com.erp.repository.CompanyRepository;
import com.erp.repository.QuotationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class QuotationService {

    private final QuotationRepository quotationRepository;
    private final CompanyRepository companyRepository;

    public QuotationService(QuotationRepository quotationRepository, CompanyRepository companyRepository) {
        this.quotationRepository = quotationRepository;
        this.companyRepository = companyRepository;
    }

    public List<Quotation> getQuotationsByCompany(Long companyId) {
        return quotationRepository.findByCompanyIdOrderByIdDesc(companyId);
    }

    public Quotation getQuotationById(Long id, Long companyId) {
        return quotationRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Quotation not found."));
    }

    @Transactional
    public Quotation createQuotation(QuotationRequest req) {
        Company company = companyRepository.findByIdForUpdate(req.getCompanyId())
                .orElseThrow(() -> new IllegalArgumentException("Invalid company ID: " + req.getCompanyId()));

        if (!company.isActive()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "HR Groups has disabled ERP access for this company.");
        }

        long count = quotationRepository.countByCompanyId(company.getId()) + 1;
        long seqNo = 609 + count;
        int year = LocalDate.now().getYear();
        String quoteNumber = (req.getQuoteNumber() != null && !req.getQuoteNumber().trim().isEmpty())
                ? req.getQuoteNumber().trim()
                : String.format("%d-%s-%d", seqNo, company.getCode(), year);

        Quotation quotation = quotationRepository
                .findFirstByCompanyIdAndQuoteNumberIgnoreCaseOrderByIdDesc(company.getId(), quoteNumber)
                .orElseGet(Quotation::new);
        if (quotation.getId() == null) {
            quotation.setQuoteNumber(quoteNumber);
            quotation.setQuoteDate(LocalDate.now());
            quotation.setCreatedBy(req.getCreatedBy());
        }
        quotation.setValidityDays(req.getValidityDays() != null ? req.getValidityDays() : 30);
        quotation.setCompany(company);

        quotation.setLeadRef(req.getLeadRef());
        quotation.setCustomerName(req.getCustomerName());
        quotation.setContactPerson(req.getContactPerson());
        quotation.setCustomerLocation(req.getCustomerLocation());
        quotation.setCustomerAddress(req.getCustomerAddress());
        quotation.setCustomerState(req.getCustomerState());
        quotation.setCustomerEmail(req.getCustomerEmail());
        quotation.setCustomerPhone(req.getCustomerPhone());

        quotation.setProductType(req.getProductType());
        quotation.setSubject(req.getSubject());
        quotation.setTechnicalSpecsJson(req.getTechnicalSpecsJson());

        quotation.setSupplierScope(req.getSupplierScope());
        quotation.setCustomerScope(req.getCustomerScope());
        quotation.setCommercialTerms(req.getCommercialTerms());
        if (!"SENT".equals(quotation.getStatus())) {
            quotation.setStatus(req.getStatus() != null ? req.getStatus() : "DRAFT");
        }

        quotation.getItems().clear();
        double subtotal = 0.0;
        if (req.getItems() != null) {
            for (QuotationRequest.QuotationItemDto itemDto : req.getItems()) {
                QuotationItem item = new QuotationItem();
                item.setItemName(itemDto.getItemName());
                item.setDescription(itemDto.getDescription());
                int qty = itemDto.getQuantity() != null ? itemDto.getQuantity() : 1;
                double price = itemDto.getUnitPrice() != null ? itemDto.getUnitPrice() : 0.0;
                double lineTotal = qty * price;
                item.setQuantity(qty);
                item.setUnit(itemDto.getUnit() != null ? itemDto.getUnit() : "Nos");
                item.setUnitPrice(price);
                item.setLineTotal(lineTotal);
                item.setQuotation(quotation);
                quotation.getItems().add(item);
                subtotal += lineTotal;
            }
        }

        double packing = req.getPackingForwarding() != null ? req.getPackingForwarding() : 0.0;
        double gstRate = req.getGstRate() != null ? req.getGstRate() : 18.0;
        double taxableAmount = subtotal + packing;
        double gstAmount = Math.round(taxableAmount * (gstRate / 100.0) * 100.0) / 100.0;
        double grandTotal = taxableAmount + gstAmount;

        // Auto-determine CGST+SGST (intra-state) vs IGST (inter-state) if not explicitly set
        String gstType = req.getGstType();
        if (gstType == null || gstType.isBlank()) {
            boolean isSameState = isCompanyHomeState(company.getCity(), req.getCustomerState());
            gstType = isSameState ? "CGST+SGST" : "IGST";
        }

        quotation.setSubtotal(subtotal);
        quotation.setPackingForwarding(packing);
        quotation.setGstRate(gstRate);
        quotation.setGstType(gstType);
        quotation.setGstAmount(gstAmount);
        quotation.setGrandTotal(grandTotal);

        return quotationRepository.save(quotation);
    }

    @Transactional
    public Quotation updateStatus(Long id, Long companyId, String status) {
        Quotation quotation = getQuotationById(id, companyId);
        quotation.setStatus(status);
        return quotationRepository.save(quotation);
    }

    @Transactional
    public void deleteQuotation(Long id, Long companyId) {
        quotationRepository.findByIdAndCompanyId(id, companyId)
                .ifPresent(quotationRepository::delete);
    }

    private boolean isCompanyHomeState(String companyCity, String customerState) {
        if (companyCity == null || customerState == null) return false;
        String city = companyCity.toLowerCase();
        String state = customerState.toLowerCase();
        if (city.contains("bengaluru") || city.contains("bangalore")) {
            return state.contains("karnataka");
        }
        if (city.contains("chennai")) {
            return state.contains("tamil nadu");
        }
        if (city.contains("hyderabad")) {
            return state.contains("telangana");
        }
        return false;
    }
}
