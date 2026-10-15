package dev.flow.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HexFormat;
import org.bouncycastle.crypto.generators.SCrypt;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.scrypt.SCryptPasswordEncoder;

/** Writes self-describing Spring scrypt hashes and reads the original Node format. */
public final class FlowPasswordEncoder implements PasswordEncoder {
    private static final String CURRENT_PREFIX = "{scrypt}";
    private static final String LEGACY_PREFIX = "{flow-scrypt}";
    private static final HexFormat HEX = HexFormat.of();
    private final SCryptPasswordEncoder current;

    public FlowPasswordEncoder() {
        this(32768, 3);
    }

    // Also lets tests model a later policy without changing stored hashes.
    FlowPasswordEncoder(int cpuCost, int parallelization) {
        if (cpuCost < 32768 || cpuCost > 131072 || Integer.bitCount(cpuCost) != 1
                || parallelization < 3 || parallelization > 8) {
            throw new IllegalArgumentException("Unsupported scrypt policy");
        }
        current = new SCryptPasswordEncoder(cpuCost, 8, parallelization, 64, 16);
    }

    @Override
    public String encode(CharSequence raw) {
        if (raw == null) throw new IllegalArgumentException("Password must not be null");
        return CURRENT_PREFIX + current.encode(raw);
    }

    @Override
    public boolean matches(CharSequence raw, String stored) {
        if (raw == null || stored == null) return false;
        if (stored.startsWith(CURRENT_PREFIX)) {
            String value = stored.substring(CURRENT_PREFIX.length());
            return validCurrent(value) && current.matches(raw, value);
        }
        String value = legacyValue(stored);
        if (value == null) return false;
        String[] parts = value.split(":", 2);
        // Legacy Node used the UTF-8 hex text as salt and fixed N/r/p=32768/8/1.
        byte[] derived = SCrypt.generate(raw.toString().getBytes(StandardCharsets.UTF_8),
                parts[0].getBytes(StandardCharsets.UTF_8), 32768, 8, 1, 64);
        return MessageDigest.isEqual(derived, HEX.parseHex(parts[1]));
    }

    @Override
    public boolean upgradeEncoding(String stored) {
        if (stored == null) return false;
        if (stored.startsWith(CURRENT_PREFIX)) {
            String value = stored.substring(CURRENT_PREFIX.length());
            return validCurrent(value) && current.upgradeEncoding(value);
        }
        return legacyValue(stored) != null;
    }

    private static String legacyValue(String stored) {
        String value = stored.startsWith(LEGACY_PREFIX)
                ? stored.substring(LEGACY_PREFIX.length()) : stored;
        return value.matches("[a-f0-9]{32}:[a-f0-9]{128}") ? value : null;
    }

    // Validate stored parameters before invoking an expensive library operation.
    // Raising these bounds is a deliberate policy change, not unbounded input parsing.
    private static boolean validCurrent(String value) {
        if (value.length() > 200) return false;
        String[] parts = value.split("\\$", -1);
        if (parts.length != 4 || !parts[0].isEmpty() || !parts[1].matches("[0-9a-f]{5,6}")) return false;
        try {
            int parameters = Integer.parseInt(parts[1], 16);
            int logN = parameters >>> 16;
            int r = (parameters >>> 8) & 255;
            int p = parameters & 255;
            return logN >= 14 && logN <= 17 && r == 8 && p >= 1 && p <= 8
                    && Base64.getDecoder().decode(parts[2]).length == 16
                    && Base64.getDecoder().decode(parts[3]).length == 64;
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
