package com.erp.dto;

import com.erp.entity.Company;

import java.util.Objects;

public record CompanyProfile(String code, String name, String city, String address, String email, String phone,
                             String website, String taxRegistration, String introduction, String letterhead) {
    public static CompanyProfile from(Company company) {
        return new CompanyProfile(company.getCode(), company.getName(), text(company.getCity()),
                text(company.getAddress()), text(company.getEmail()), text(company.getPhone()), text(company.getWebsite()),
                text(company.getTaxRegistration()), text(company.getIntroduction()), text(company.getLetterhead()));
    }

    private static String text(String value) {
        return Objects.toString(value, "");
    }
}
