package com.firststep.mapping;

import java.util.List;

public class InvalidMappingException extends RuntimeException {

    private final List<String> errors;

    public InvalidMappingException(List<String> errors) {
        super(String.join("; ", errors));
        this.errors = List.copyOf(errors);
    }

    public List<String> getErrors() {
        return errors;
    }
}
