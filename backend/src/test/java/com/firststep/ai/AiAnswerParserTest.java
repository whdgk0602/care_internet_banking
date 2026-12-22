package com.firststep.ai;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AiAnswerParserTest {

    private final AiAnswerParser parser = new AiAnswerParser(JsonMapper.builder().build());

    private static final String VALID = """
            {"placements":[
              {"intentKey":"enter-amount","elementRef":"@field:보낼 금액","submitElementRef":"@button:다음","confidence":0.95,"reason":"금액 칸"},
              {"intentKey":"select-bank","elementRef":"@button:새싹은행","submitElementRef":null,"confidence":0.9,"reason":"은행 버튼"}]}""";

    @Test
    void parsesAValidAnswer() {
        AiScreenAnswer answer = parser.parse(VALID);

        assertThat(answer.placements()).hasSize(2);
        assertThat(answer.placements().get(0)).isEqualTo(
                new AiPlacement("enter-amount", "@field:보낼 금액", "@button:다음", 0.95, "금액 칸"));
        assertThat(answer.placements().get(1).submitElementRef()).isNull();
    }

    @Test
    void acceptsAnEmptyAnswerForAScreenWithNoIntent() {
        assertThat(parser.parse("{\"placements\":[]}").placements()).isEmpty();
    }

    @Test
    void acceptsJsonWrappedInACodeFence() {
        assertThat(parser.parse("```json\n" + VALID + "\n```").placements()).hasSize(2);
    }

    @Test
    void rejectsTextThatIsNotJson() {
        assertThatThrownBy(() -> parser.parse("not json")).isInstanceOf(AiUnavailableException.class);
    }

    @Test
    void rejectsAnswerWithoutPlacements() {
        assertThatThrownBy(() -> parser.parse("{}")).isInstanceOf(AiUnavailableException.class);
    }

    @Test
    void rejectsPlacementWithoutConfidence() {
        String missing = """
                {"placements":[{"intentKey":"login","elementRef":"@field:간편비밀번호","submitElementRef":null,"reason":"칸"}]}""";
        assertThatThrownBy(() -> parser.parse(missing)).isInstanceOf(AiUnavailableException.class);
    }

    @Test
    void rejectsNullOrEmptyText() {
        assertThatThrownBy(() -> parser.parse(null)).isInstanceOf(AiUnavailableException.class);
        assertThatThrownBy(() -> parser.parse("  ")).isInstanceOf(AiUnavailableException.class);
    }
}
