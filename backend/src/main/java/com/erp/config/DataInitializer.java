package com.erp.config;

import com.erp.entity.Company;
import com.erp.entity.User;
import com.erp.repository.CompanyRepository;
import com.erp.repository.UserRepository;
import com.erp.service.CompanyService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;

    private final CompanyService companyService;
    private final Environment environment;

    public DataInitializer(CompanyRepository companyRepository, UserRepository userRepository,
                           CompanyService companyService, Environment environment) {
        this.companyRepository = companyRepository;
        this.userRepository = userRepository;
        this.companyService = companyService;
        this.environment = environment;
    }

    @Override
    public void run(String... args) {
        if (companyRepository.count() == 0) {
            Company c1 = companyRepository.save(new Company(
                    "MCE-CRANES",
                    "Malgudi Heavy Cranes Pvt Ltd",
                    "Bengaluru",
                    true
            ));

            Company c2 = companyRepository.save(new Company(
                    "MCE-SPARES",
                    "Malgudi Industrial Spares Ltd",
                    "Chennai",
                    true
            ));

            Company c3 = companyRepository.save(new Company(
                    "MCE-AUTO",
                    "Malgudi Automation & Systems",
                    "Hyderabad",
                    true
            ));

            if (userRepository.count() == 0) {
                userRepository.save(new User(
                        "Aditya Sharma",
                        "admin",
                        "admin@malgudi.com",
                        "admin123",
                        "ROLE_ADMIN",
                        "APPROVED",
                        c1
                ));
            }
        }

        String ownerLogin = environment.getProperty("erp.owner.login");
        String ownerPassword = environment.getProperty("erp.owner.password");
        if (ownerLogin != null || ownerPassword != null) {
            companyService.initializeOwner(ownerLogin, ownerPassword);
        }

        // Backfill loginId and status for any existing users created before Login ID & approval workflow
        List<User> allUsers = userRepository.findAll();
        for (User u : allUsers) {
            boolean dirty = false;
            if (u.getLoginId() == null || u.getLoginId().trim().isEmpty()) {
                String base = (u.getEmail() != null && u.getEmail().contains("@"))
                        ? u.getEmail().substring(0, u.getEmail().indexOf('@')).trim().toLowerCase()
                        : ("user" + u.getId());
                u.setLoginId(base);
                dirty = true;
            }
            if (u.getStatus() == null || u.getStatus().trim().isEmpty()) {
                u.setStatus("APPROVED");
                dirty = true;
            }
            if (dirty) {
                userRepository.save(u);
            }
        }
    }
}
