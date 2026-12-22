package com.firststep.ai;

/** No captured screens for the app yet: there is nothing for the AI to read. */
public class NoScreensException extends RuntimeException {

    public NoScreensException(String appId) {
        super("No captured screens for app: " + appId);
    }
}
