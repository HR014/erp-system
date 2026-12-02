package com.erp.service;

import com.erp.dto.CompanyDto;
import com.erp.repository.CompanyRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class CompanyService {

    private final CompanyRepository companyRepository;

    public CompanyService(CompanyRepository companyRepository) {
        this.companyRepository = companyRepository;
    }

    public List<CompanyDto> getActiveCompanies() {
        return companyRepository.findByActiveTrue()
                .stream()
                .map(c -> new CompanyDto(c.getId(), c.getCode(), c.getName(), c.getCity()))
                .collect(Collectors.toList());
    }
}
