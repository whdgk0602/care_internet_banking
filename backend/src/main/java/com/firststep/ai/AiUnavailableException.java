package com.firststep.ai;

/** The AI could not answer (not configured, timed out, refused, broke the format, out of quota). */
public class AiUnavailableException extends RuntimeException {

    public AiUnavailableException(String message) {
        super(message);
    }

    public AiUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
