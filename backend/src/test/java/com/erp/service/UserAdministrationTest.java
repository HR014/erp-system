package com.erp.service;

import com.erp.dto.LoginRequest;
import com.erp.dto.CompanyProfile;
import com.erp.dto.SignupRequest;
import com.erp.entity.Company;
import com.erp.entity.User;
import com.erp.repository.CompanyRepository;
import com.erp.repository.PasswordResetRequestRepository;
import com.erp.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class UserAdministrationTest {
    private final UserRepository users = mock(UserRepository.class);
    private final CompanyRepository companies = mock(CompanyRepository.class);
    private final PasswordResetRequestRepository resets = mock(PasswordResetRequestRepository.class);
    private final AuthService auth = new AuthService(users, companies, resets);
    private final UserService service = new UserService(users, companies, resets);
    private final Company company = new Company();
    private User admin;

    @BeforeEach
    void setUp() {
        company.setId(3L);
        admin = new User("Admin", "admin", "admin@example.test", "existing password", "ROLE_ADMIN", "APPROVED", company);
        admin.setId(1L);
        when(users.findById(1L)).thenReturn(Optional.of(admin));
        when(companies.findByIdForUpdate(3L)).thenReturn(Optional.of(company));
    }

    @Test
    void adminSessionComesFromLogin() {
        assertEquals(401, assertThrows(ResponseStatusException.class, () -> auth.requireAdmin("Bearer 1")).getStatusCode().value());
        when(users.findByLoginIdIgnoreCaseAndCompanyId("admin", 3L)).thenReturn(Optional.of(admin));
        LoginRequest login = new LoginRequest();
        login.setCompanyId(3L);
        login.setLoginId("admin");
        login.setPassword("existing password");
        String header = "Bearer " + auth.authenticate(login).getToken();
        assertSame(admin, auth.requireAdmin(header));
        admin.setRole("ROLE_SALES");
        assertEquals(403, assertThrows(ResponseStatusException.class, () -> auth.requireAdmin(header)).getStatusCode().value());
    }

    @Test
    void addCreatesApprovedUserInTheAdminCompany() {
        SignupRequest input = profile();
        input.setCompanyId(999L);
        input.setPassword("initial password");
        when(users.save(any(User.class))).thenAnswer(call -> call.getArgument(0));
        User result = service.createUser(admin, input);
        assertSame(company, result.getCompany());
        assertEquals("APPROVED", result.getStatus());
        assertNotEquals(input.getPassword(), result.getPassword());
        assertTrue(AccountPasswords.matches(input.getPassword(), result.getPassword()));
    }

    @Test
    void editChangesNameLoginAndRoleAndDeleteClearsResetRequests() {
        User staff = new User("Old name", "old", "", "old", "ROLE_SALES", "APPROVED", company);
        staff.setId(2L);
        when(users.findById(2L)).thenReturn(Optional.of(staff));
        when(users.save(staff)).thenReturn(staff);
        User updated = service.updateUser(admin, 2L, profile());
        assertEquals("New name", updated.getName());
        assertEquals("new.login", updated.getLoginId());
        assertEquals("ROLE_DESIGN", updated.getRole());
        assertEquals("old", updated.getPassword());

        service.deleteUser(admin, 2L);
        var order = inOrder(resets, users);
        order.verify(resets).deleteByUserId(2L);
        order.verify(resets).flush();
        order.verify(users).delete(staff);
    }

    @Test
    void blocksCrossCompanyEditsAndSelfDeletion() {
        Company other = new Company();
        other.setId(4L);
        User staff = new User("Other", "other", "", "old", "ROLE_SALES", "APPROVED", other);
        staff.setId(2L);
        when(users.findById(2L)).thenReturn(Optional.of(staff));
        assertEquals(404, assertThrows(ResponseStatusException.class,
                () -> service.updateUser(admin, 2L, profile())).getStatusCode().value());
        assertEquals(400, assertThrows(ResponseStatusException.class,
                () -> service.deleteUser(admin, 1L)).getStatusCode().value());
        verify(users, never()).delete(any());
    }

    @Test
    void registrationCannotAddAnAdminToAnExistingCompany() {
        when(companies.findByCode("EXISTING")).thenReturn(Optional.of(company));
        new CompanyService(companies, users).registerCompany(java.util.Map.of(
                "code", "EXISTING", "name", "Company", "adminLoginId", "another", "adminPassword", "some password"));
        verify(users, never()).save(any());
    }

    @Test
    void companyProfileUsesTheSignedInCompanyAndPreservesItsCode() {
        company.setCode("ERP-3");
        when(companies.save(company)).thenReturn(company);
        CompanyService profiles = new CompanyService(companies, users);
        CompanyProfile submitted = new CompanyProfile("OTHER", " Company name ", "Pune",
                "Office address", "office@example.test", "123", "example.test", "REG-003",
                "Company introduction", "data:image/png;base64,iVBORw0KGgo=");
        CompanyProfile result = profiles.updateProfile(admin, submitted);
        assertEquals("ERP-3", result.code());
        assertEquals("Company name", result.name());
        CompanyProfile stored = profiles.getProfile(admin);
        assertEquals("Office address", stored.address());
        assertEquals(submitted.letterhead(), stored.letterhead());
        assertEquals(submitted.introduction(), stored.introduction());
        assertEquals(submitted.taxRegistration(), stored.taxRegistration());
        verify(companies).findByIdForUpdate(3L);
    }

    @Test
    void managerUsesStandardLoginWithoutCompanyIfTheLoginIdIsUnique() {
        admin.setRole("ROLE_OPERATIONS_MANAGER");
        when(users.findByLoginIdIgnoreCaseOrEmailIgnoreCase("admin", "admin"))
                .thenReturn(java.util.List.of(admin));
        LoginRequest request = new LoginRequest();
        request.setLoginId("admin");
        request.setPassword("existing password");
        assertTrue(auth.authenticate(request).isSuccess());
        when(users.findByLoginIdIgnoreCaseOrEmailIgnoreCase("admin", "admin"))
                .thenReturn(java.util.List.of(admin, admin));
        assertFalse(auth.authenticate(request).isSuccess());
    }

    @Test
    void newCompanyAwaitsOwnerApprovalAndOwnerCompanyCannotBeSuspended() {
        CompanyService profiles = new CompanyService(companies, users);
        when(companies.save(any(Company.class))).thenAnswer(call -> {
            Company record = call.getArgument(0);
            record.setId(5L);
            return record;
        });
        var result = profiles.registerCompany(java.util.Map.of("code", "NEWCO", "name", "New Company",
                "adminLoginId", "newco.admin", "adminPassword", "initial password"));
        assertEquals(false, result.get("active"));
        verify(users).save(argThat(user -> !user.getCompany().isActive()));

        assertTrue(profiles.setErpAccess(3L, true).active());
        assertFalse(profiles.setErpAccess(3L, false).active());

        company.setCode(Company.OWNER_CODE);
        assertEquals(404, assertThrows(ResponseStatusException.class,
                () -> profiles.setErpAccess(3L, false)).getStatusCode().value());
        assertEquals(false, profiles.registerCompany(java.util.Map.of(
                "code", "hr-groups", "name", "Reserved")).get("success"));
    }

    @Test
    void suspendedCompanyMustSignInAgainAfterAccessIsEnabled() {
        when(users.findByLoginIdIgnoreCaseAndCompanyId("admin", 3L)).thenReturn(Optional.of(admin));
        LoginRequest login = new LoginRequest();
        login.setCompanyId(3L);
        login.setLoginId("admin");
        login.setPassword("existing password");
        String authorization = "Bearer " + auth.authenticate(login).getToken();
        assertEquals(403, assertThrows(ResponseStatusException.class,
                () -> auth.requireOwner(authorization)).getStatusCode().value());

        company.setActive(false);
        assertFalse(auth.authenticate(login).isSuccess());
        assertEquals(403, assertThrows(ResponseStatusException.class,
                () -> auth.requireTenantSession(authorization)).getStatusCode().value());
        auth.revokeCompanySessions(3L);

        company.setActive(true);
        assertEquals(401, assertThrows(ResponseStatusException.class,
                () -> auth.requireTenantSession(authorization)).getStatusCode().value());
        assertTrue(auth.authenticate(login).isSuccess());
    }

    @Test
    void ownerCanUseStandardLoginEvenWhenATenantUsesTheSameId() {
        Company ownerCompany = new Company(Company.OWNER_CODE, "HR Groups", "", true);
        ownerCompany.setId(10L);
        User owner = new User("Owner", "admin", null, "owner password",
                AuthService.OWNER_ROLE, "APPROVED", ownerCompany);
        owner.setId(10L);
        when(users.findById(10L)).thenReturn(Optional.of(owner));
        when(users.findByLoginIdIgnoreCaseOrEmailIgnoreCase("admin", "admin"))
                .thenReturn(java.util.List.of(admin, owner));
        LoginRequest login = new LoginRequest();
        login.setLoginId("admin");
        login.setPassword("owner password");
        String authorization = "Bearer " + auth.authenticate(login).getToken();
        assertSame(owner, auth.requireOwner(authorization));
    }

    @Test
    void ownerCreatesInactiveCompanyWithAnAdministrator() {
        when(companies.save(any(Company.class))).thenAnswer(call -> {
            Company created = call.getArgument(0);
            created.setId(5L);
            return created;
        });
        CompanyService service = new CompanyService(companies, users);
        CompanyProfile profile = new CompanyProfile("demo-new", "Demo New", "Pune", "Sample address",
                "office@example.test", "", "", "", "Sample introduction", "");
        var result = service.addRegisteredCompany(new CompanyService.OwnerCompanyRegistration(
                profile, "Demo Admin", "demo.admin", "admin@example.test", "initial password"));
        assertEquals("DEMO-NEW", result.company().code());
        assertFalse(result.company().active());
        assertNull(result.company().verifiedAt());
        verify(users).save(argThat(user -> user.getCompany().getId() == 5L
                && "demo.admin".equals(user.getLoginId())
                && AccountPasswords.matches("initial password", user.getPassword())));
    }

    @Test
    void ownerVerifiesOnlyTheCurrentProfileAndLaterEditsClearVerification() {
        company.setCode("ERP-3");
        company.setName("Original");
        CompanyService service = new CompanyService(companies, users);
        CompanyProfile original = CompanyProfile.from(company);
        assertNotNull(service.verifyRegisteredCompany(3L, original).company().verifiedAt());
        assertNotNull(service.updateRegisteredCompany(3L, original).company().verifiedAt());

        CompanyProfile changed = new CompanyProfile("ERP-3", "Updated", "", "", "", "", "", "", "", "");
        assertNull(service.updateRegisteredCompany(3L, changed).company().verifiedAt());
        assertEquals(409, assertThrows(ResponseStatusException.class,
                () -> service.verifyRegisteredCompany(3L, original)).getStatusCode().value());
    }

    private SignupRequest profile() {
        SignupRequest request = new SignupRequest();
        request.setName("New name");
        request.setLoginId("new.login");
        request.setEmail("new@example.test");
        request.setRole("ROLE_DESIGN");
        return request;
    }
}
