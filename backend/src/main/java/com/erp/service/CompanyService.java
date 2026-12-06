package com.erp.service;

import com.erp.dto.CompanyDto;
import com.erp.dto.CompanyProfile;
import com.erp.entity.Company;
import com.erp.entity.User;
import com.erp.repository.CompanyRepository;
import com.erp.repository.UserRepository;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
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

    @Transactional
    public void initializeOwner(String loginId, String password) {
        if (loginId == null || loginId.isBlank() || password == null || password.length() < 16) {
            throw new IllegalArgumentException("ERP owner setup requires a login ID and a password of at least 16 characters.");
        }

        Company owner = companyRepository.findByCode(Company.OWNER_CODE)
                .orElseGet(() -> companyRepository.save(new Company(Company.OWNER_CODE, "HR Groups", "", true)));
        owner = companyRepository.findByIdForUpdate(owner.getId()).orElseThrow();
        Optional<User> account = userRepository.findByLoginIdIgnoreCaseAndCompanyId(loginId.trim(), owner.getId());
        if (account.isPresent()) {
            if (!AuthService.OWNER_ROLE.equals(account.get().getRole())) {
                throw new IllegalStateException("This ERP owner Login ID already belongs to another account.");
            }
            return;
        }
        if (!userRepository.findByLoginIdIgnoreCaseOrEmailIgnoreCase(loginId.trim(), loginId.trim()).isEmpty()) {
            throw new IllegalStateException("ERP owner setup requires a unique Login ID.");
        }
        userRepository.save(new User("HR Groups Owner", loginId.trim(), null, AccountPasswords.hash(password),
                AuthService.OWNER_ROLE, "APPROVED", owner));
    }

    public record RegisteredCompany(Long id, String code, String name, String city, boolean active, Instant verifiedAt) {
        static RegisteredCompany from(Company company) {
            return new RegisteredCompany(company.getId(), company.getCode(), company.getName(),
                    company.getCity(), company.isActive(), company.getVerifiedAt());
        }
    }

    public record CompanyAdmin(String name, String loginId, String email, String status) {}

    public record RegisteredCompanyDetails(RegisteredCompany company, CompanyProfile profile, List<CompanyAdmin> admins) {}

    public record OwnerCompanyRegistration(CompanyProfile profile, String adminName, String adminLoginId,
                                           String adminEmail, String adminPassword) {}

    @Transactional(readOnly = true)
    public RegisteredCompanyDetails getRegisteredCompany(Long id) {
        Company company = companyRepository.findById(id)
                .filter(record -> !Company.OWNER_CODE.equals(record.getCode()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Registered company not found."));
        return registeredCompanyDetails(company);
    }

    @Transactional
    public RegisteredCompanyDetails updateRegisteredCompany(Long id, CompanyProfile input) {
        Company company = lockRegisteredCompany(id);
        applyProfile(company, input);
        return registeredCompanyDetails(company);
    }

    @Transactional
    public RegisteredCompanyDetails verifyRegisteredCompany(Long id, CompanyProfile reviewedProfile) {
        Company company = lockRegisteredCompany(id);
        if (!CompanyProfile.from(company).equals(reviewedProfile)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Company details changed. Reopen the company and review the latest details.");
        }
        company.setVerifiedAt(Instant.now());
        return registeredCompanyDetails(company);
    }

    @Transactional
    public RegisteredCompanyDetails addRegisteredCompany(OwnerCompanyRegistration input) {
        if (input.profile() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Company details are required.");
        }
        String code = profileValue(input.profile().code(), 255, "Company code").toUpperCase(Locale.ROOT);
        if (!code.matches("[A-Z0-9]+(?:[-_][A-Z0-9]+)*") || Company.OWNER_CODE.equals(code)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use a company code with letters, numbers, hyphens or underscores.");
        }
        if (companyRepository.findByCode(code).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This company code is already registered.");
        }
        String loginId = profileValue(input.adminLoginId(), 255, "Admin Login ID");
        String password = input.adminPassword();
        if (loginId.isBlank() || password == null || password.isBlank() || password.length() < 8 || password.length() > 256) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter an admin Login ID and a password between 8 and 256 characters.");
        }
        String email = profileEmail(input.adminEmail(), "Admin email").toLowerCase(Locale.ROOT);
        String name = profileValue(input.adminName(), 255, "Admin name");
        Company company = createCompany(code, input.profile());
        createCompanyAdmin(company, loginId, email, name.isEmpty() ? company.getName() : name, password);
        return registeredCompanyDetails(company);
    }

    private RegisteredCompanyDetails registeredCompanyDetails(Company company) {
        List<CompanyAdmin> admins = userRepository.findByCompanyIdAndRoleOrderByIdAsc(company.getId(), "ROLE_ADMIN")
                .stream()
                .map(user -> new CompanyAdmin(user.getName(), user.getLoginId(), user.getEmail(), user.getStatus()))
                .toList();
        return new RegisteredCompanyDetails(RegisteredCompany.from(company), CompanyProfile.from(company), admins);
    }

    public List<RegisteredCompany> getRegisteredCompanies() {
        return companyRepository.findAll(Sort.by("name", "id")).stream()
                .filter(company -> !Company.OWNER_CODE.equals(company.getCode()))
                .map(RegisteredCompany::from).toList();
    }

    @Transactional
    public RegisteredCompany setErpAccess(Long id, boolean active) {
        Company company = lockRegisteredCompany(id);
        company.setActive(active);
        return RegisteredCompany.from(company);
    }

    private Company lockRegisteredCompany(Long id) {
        return companyRepository.findByIdForUpdate(id)
                .filter(record -> !Company.OWNER_CODE.equals(record.getCode()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Registered company not found."));
    }

    public List<CompanyDto> getActiveCompanies() {
        return companyRepository.findByActiveTrue()
                .stream()
                .filter(company -> !Company.OWNER_CODE.equals(company.getCode()))
                .map(c -> new CompanyDto(c.getId(), c.getCode(), c.getName(), c.getCity()))
                .collect(Collectors.toList());
    }

    public Optional<CompanyDto> getByCode(String code) {
        if (code == null || code.trim().isEmpty()) return Optional.empty();
        return companyRepository.findByCode(code.trim().toUpperCase(java.util.Locale.ROOT))
                .filter(company -> !Company.OWNER_CODE.equals(company.getCode()))
                .map(c -> new CompanyDto(c.getId(), c.getCode(), c.getName(), c.getCity()));
    }

    public CompanyProfile getProfile(User admin) {
        return CompanyProfile.from(admin.getCompany());
    }

    @Transactional
    public CompanyProfile updateProfile(User admin, CompanyProfile input) {
        Company company = companyRepository.findByIdForUpdate(admin.getCompany().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Company not found."));
        applyProfile(company, input);
        return CompanyProfile.from(companyRepository.save(company));
    }

    private void applyProfile(Company company, CompanyProfile input) {
        CompanyProfile before = CompanyProfile.from(company);
        String name = profileValue(input.name(), 255, "Company name");
        if (name.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Company name is required.");
        }
        company.setName(name);
        company.setCity(profileValue(input.city(), 255, "City"));
        company.setAddress(profileValue(input.address(), 1000, "Address"));
        company.setEmail(profileEmail(input.email(), "Company email"));
        company.setPhone(profileValue(input.phone(), 255, "Phone"));
        company.setWebsite(profileValue(input.website(), 255, "Website"));
        company.setTaxRegistration(profileValue(input.taxRegistration(), 255, "Registration number"));
        company.setIntroduction(profileValue(input.introduction(), 3000, "Introduction"));
        company.setLetterhead(validateLetterhead(input.letterhead()));
        if (!before.equals(CompanyProfile.from(company))) {
            company.setVerifiedAt(null);
        }
    }

    private String profileEmail(String rawEmail, String label) {
        String email = profileValue(rawEmail, 255, label);
        if (!email.isEmpty() && !email.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + " is invalid.");
        }
        return email;
    }

    private Company createCompany(String code, CompanyProfile input) {
        Company company = new Company(code, input.name(), input.city(), false);
        applyProfile(company, input);
        return companyRepository.save(company);
    }

    private void createCompanyAdmin(Company company, String loginId, String email, String name, String password) {
        userRepository.save(new User(name, loginId, email, AccountPasswords.hash(password),
                "ROLE_ADMIN", "APPROVED", company));
    }

    private String profileValue(String value, int max, String label) {
        String result = value == null ? "" : value.trim();
        if (result.length() > max) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + " is too long.");
        }
        return result;
    }

    private String validateLetterhead(String value) {
        String image = profileValue(value, 450_000, "Letterhead image");
        if (image.isEmpty()) return "";
        int comma = image.indexOf(',');
        if (comma < 0 || !List.of("data:image/jpeg;base64", "data:image/png;base64").contains(image.substring(0, comma))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use a PNG or JPEG letterhead.");
        }
        try {
            if (Base64.getDecoder().decode(image.substring(comma + 1)).length == 0) {
                throw new IllegalArgumentException();
            }
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid letterhead image.");
        }
        return image;
    }

    private String registrationField(Map<String, Object> request, String key) {
        return request.get(key) instanceof String value ? value : "";
    }

    @Transactional
    public Map<String, Object> registerCompany(Map<String, Object> body) {
        Map<String, Object> res = new HashMap<>();
        String code = body.get("code") != null ? String.valueOf(body.get("code")).trim().toUpperCase(java.util.Locale.ROOT) : "";
        String name = body.get("name") != null ? String.valueOf(body.get("name")).trim() : "";
        String city = body.get("city") != null ? String.valueOf(body.get("city")).trim() : "";

        if (code.isEmpty() || name.isEmpty()) {
            res.put("success", false);
            res.put("message", "Company Code and Company Name are required.");
            return res;
        }

        if (Company.OWNER_CODE.equals(code)) {
            return Map.of("success", false, "message", "This company code is reserved.");
        }

        Optional<Company> existing = companyRepository.findByCode(code);
        Company company;
        boolean createdCompany = false;
        if (existing.isPresent()) {
            company = existing.get();
        } else {
            company = createCompany(code, new CompanyProfile(code, name, city,
                    registrationField(body, "address"), registrationField(body, "email"),
                    registrationField(body, "phone"), registrationField(body, "website"),
                    registrationField(body, "taxRegistration"), registrationField(body, "introduction"),
                    registrationField(body, "letterhead")));
            createdCompany = true;
        }

        // Optionally create the initial Admin user for a newly registered company
        String adminLoginId = body.get("adminLoginId") != null ? String.valueOf(body.get("adminLoginId")).trim() : "";
        String adminEmail = body.get("adminEmail") != null ? String.valueOf(body.get("adminEmail")).trim().toLowerCase() : "";
        String adminName = body.get("adminName") != null ? String.valueOf(body.get("adminName")).trim() : (name + " Admin");
        String adminPassword = body.get("adminPassword") != null ? String.valueOf(body.get("adminPassword")) : "";

        if (createdCompany && !adminLoginId.isEmpty() && !adminPassword.isEmpty()) {
            boolean loginExists = userRepository.findByLoginIdIgnoreCaseAndCompanyId(adminLoginId, company.getId()).isPresent();
            if (!loginExists) {
                createCompanyAdmin(company, adminLoginId, adminEmail, adminName, adminPassword);
            }
        }

        res.put("success", true);
        res.put("created", createdCompany);
        res.put("active", company.isActive());
        res.put("message", createdCompany
                ? "Company '" + name + "' [" + code + "] registered. HR Groups must enable ERP access before sign-in."
                : "Company '" + company.getName() + "' [" + company.getCode() + "] is already registered.");
        res.put("company", new CompanyDto(company.getId(), company.getCode(), company.getName(), company.getCity()));
        return res;
    }
}
