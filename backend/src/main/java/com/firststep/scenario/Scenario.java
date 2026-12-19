package com.firststep.scenario;

import java.util.List;

public record Scenario(String id, String title, List<List<Intent>> stages) {
}
