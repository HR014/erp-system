package com.erp.dto;

public class LoginResponse {
    private boolean success;
    private String message;
    private String token;
    private Long userId;
    private String name;
    private String loginId;
    private String email;
    private String role;
    private String allowedModules;
    private Long companyId;
    private String companyCode;
    private String companyName;
    private CompanyProfile companyProfile;

    public LoginResponse() {
    }

    public static LoginResponse failure(String message) {
        LoginResponse response = new LoginResponse();
        response.setSuccess(false);
        response.setMessage(message);
        return response;
    }

    public static LoginResponse success(String message, String token, Long userId, String name,
                                        String loginId, String email, String role, Long companyId,
                                        String companyCode, String companyName) {
        LoginResponse response = new LoginResponse();
        response.setSuccess(true);
        response.setMessage(message);
        response.setToken(token);
        response.setUserId(userId);
        response.setName(name);
        response.setLoginId(loginId);
        response.setEmail(email);
        response.setRole(role);
        response.setCompanyId(companyId);
        response.setCompanyCode(companyCode);
        response.setCompanyName(companyName);
        return response;
    }

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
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

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public Long getCompanyId() {
        return companyId;
    }

    public void setCompanyId(Long companyId) {
        this.companyId = companyId;
    }

    public String getCompanyCode() {
        return companyCode;
    }

    public void setCompanyCode(String companyCode) {
        this.companyCode = companyCode;
    }

    public String getCompanyName() {
        return companyName;
    }

    public void setCompanyName(String companyName) {
        this.companyName = companyName;
    }
    public CompanyProfile getCompanyProfile() {
        return companyProfile;
    }

    public void setCompanyProfile(CompanyProfile companyProfile) {
        this.companyProfile = companyProfile;
    }

    public String getAllowedModules() {
        return allowedModules;
    }

    public void setAllowedModules(String allowedModules) {
        this.allowedModules = allowedModules;
    }
}
