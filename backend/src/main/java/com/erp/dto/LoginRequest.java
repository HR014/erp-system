package com.erp.dto;

public class LoginRequest {
    private Long companyId;
    private String loginId;
    private String email;
    private String password;

    public LoginRequest() {
    }

    public LoginRequest(Long companyId, String loginId, String email, String password) {
        this.companyId = companyId;
        this.loginId = loginId;
        this.email = email;
        this.password = password;
    }

    public Long getCompanyId() {
        return companyId;
    }

    public void setCompanyId(Long companyId) {
        this.companyId = companyId;
    }

    public String getLoginId() {
        return loginId;
    }

    public void setLoginId(String loginId) {
        this.loginId = loginId;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }
}
