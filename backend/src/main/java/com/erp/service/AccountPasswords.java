package com.erp.service;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

final class AccountPasswords {
    private static final String PREFIX = "pbkdf2:";
    private static final int ITERATIONS = 600_000;
    private static final SecureRandom RANDOM = new SecureRandom();

    private AccountPasswords() {}

    static String hash(String password) {
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        Base64.Encoder encoder = Base64.getEncoder();
        return PREFIX + encoder.encodeToString(salt) + ":" + encoder.encodeToString(derive(password, salt));
    }

    static boolean matches(String password, String stored) {
        if (stored == null) return false;
        if (!stored.startsWith(PREFIX)) return stored.equals(password);
        String[] parts = stored.split(":");
        if (parts.length != 3) return false;
        try {
            Base64.Decoder decoder = Base64.getDecoder();
            return MessageDigest.isEqual(decoder.decode(parts[2]), derive(password, decoder.decode(parts[1])));
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    static String fromResetRequest(String stored) {
        return stored.startsWith(PREFIX) ? stored : hash(stored);
    }

    private static byte[] derive(String password, byte[] salt) {
        PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, ITERATIONS, 256);
        try {
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Password hashing unavailable", ex);
        } finally {
            spec.clearPassword();
        }
    }
}
