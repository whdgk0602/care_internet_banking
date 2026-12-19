package com.firststep.screen;

import java.util.List;

public class InvalidScreensException extends RuntimeException {

    private final List<String> errors;

    public InvalidScreensException(List<String> errors) {
        super(String.join("; ", errors));
        this.errors = List.copyOf(errors);
    }

    public List<String> getErrors() {
        return errors;
    }
}
