package com.erp.service;

import com.erp.dto.CompanyDto;
import com.erp.entity.Company;
import com.erp.entity.User;
import com.erp.repository.CompanyRepository;
import com.erp.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class CompanyService {

    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;

    public CompanyService(CompanyRepository companyRepository, UserRepository userRepository) {
        this.companyRepository = companyRepository;
        this.userRepository = userRepository;
    }

    public List<CompanyDto> getActiveCompanies() {
        return companyRepository.findByActiveTrue()
                .stream()
                .map(c -> new CompanyDto(c.getId(), c.getCode(), c.getName(), c.getCity()))
                .collect(Collectors.toList());
    }

    public Optional<CompanyDto> getByCode(String code) {
        if (code == null || code.trim().isEmpty()) return Optional.empty();
        return companyRepository.findByCode(code.trim().toUpperCase())
                .map(c -> new CompanyDto(c.getId(), c.getCode(), c.getName(), c.getCity()));
    }

    public Map<String, Object> registerCompany(Map<String, Object> body) {
        Map<String, Object> res = new HashMap<>();
        String code = body.get("code") != null ? String.valueOf(body.get("code")).trim().toUpperCase() : "";
        String name = body.get("name") != null ? String.valueOf(body.get("name")).trim() : "";
        String city = body.get("city") != null ? String.valueOf(body.get("city")).trim() : "";

        if (code.isEmpty() || name.isEmpty()) {
            res.put("success", false);
            res.put("message", "Company Code and Company Name are required.");
            return res;
        }

        Optional<Company> existing = companyRepository.findByCode(code);
        Company company;
        boolean createdCompany = false;
        if (existing.isPresent()) {
            company = existing.get();
        } else {
            company = companyRepository.save(new Company(code, name, city.isEmpty() ? "India" : city, true));
            createdCompany = true;
        }

        // Optionally create the initial Admin user for a newly registered company
        String adminLoginId = body.get("adminLoginId") != null ? String.valueOf(body.get("adminLoginId")).trim() : "";
        String adminEmail = body.get("adminEmail") != null ? String.valueOf(body.get("adminEmail")).trim().toLowerCase() : "";
        String adminName = body.get("adminName") != null ? String.valueOf(body.get("adminName")).trim() : (name + " Admin");
        String adminPassword = body.get("adminPassword") != null ? String.valueOf(body.get("adminPassword")) : "";

        if (!adminLoginId.isEmpty() && !adminPassword.isEmpty()) {
            boolean loginExists = userRepository.findByLoginIdIgnoreCaseAndCompanyId(adminLoginId, company.getId()).isPresent();
            if (!loginExists) {
                userRepository.save(new User(
                        adminName,
                        adminLoginId,
                        adminEmail,
                        adminPassword,
                        "ROLE_ADMIN",
                        "APPROVED",
                        company
                ));
            }
        }

        res.put("success", true);
        res.put("created", createdCompany);
        res.put("message", createdCompany
                ? "Company '" + name + "' [" + code + "] registered for ERP."
                : "Company '" + company.getName() + "' [" + company.getCode() + "] is already registered.");
        res.put("company", new CompanyDto(company.getId(), company.getCode(), company.getName(), company.getCity()));
        return res;
    }
}
