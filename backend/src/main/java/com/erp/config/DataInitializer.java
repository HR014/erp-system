package com.erp.config;

import com.erp.entity.Company;
import com.erp.entity.User;
import com.erp.repository.CompanyRepository;
import com.erp.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;

    public DataInitializer(CompanyRepository companyRepository, UserRepository userRepository) {
        this.companyRepository = companyRepository;
        this.userRepository = userRepository;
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
                        "admin@malgudi.com",
                        "admin123",
                        "ROLE_ADMIN",
                        c1
                ));

                userRepository.save(new User(
                        "Pooja Verma",
                        "ops@malgudi.com",
                        "ops123",
                        "ROLE_OPERATIONS_MANAGER",
                        c1
                ));

                userRepository.save(new User(
                        "Karthik Raja",
                        "spares.admin@malgudi.com",
                        "spares123",
                        "ROLE_ADMIN",
                        c2
                ));
            }
        }
    }
}
