package com.firststep.nav;

import com.firststep.ai.AiUnavailableException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClassifyControllerTest {

    @MockitoBean
    DestinationClassifier classifier;

    @Autowired
    MockMvc mockMvc;

    private ResultActions classify(String ip, String text) throws Exception {
        return mockMvc.perform(post("/api/destinations/classify")
                .with(r -> { r.setRemoteAddr(ip); return r; })
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"text\":\"" + text + "\"}"));
    }

    @Test
    void answersTheAisDestination() throws Exception {
        when(classifier.classify(anyString())).thenReturn("balance");
        classify("10.0.0.1", "통장에 돈 얼마나 있나").andExpect(status().isOk()).andExpect(jsonPath("$.destination").value("balance"));
    }

    @Test
    void masksDigitsBeforeAi() throws Exception {
        when(classifier.classify(anyString())).thenReturn("transfer");
        classify("10.0.0.2", "아들한테 50000원 보내고 싶어").andExpect(status().isOk());
        verify(classifier).classify("아들한테 #원 보내고 싶어");
    }

    @Test
    void rejectsEmptyOrLongText() throws Exception {
        classify("10.0.0.3", "").andExpect(status().isBadRequest());
        classify("10.0.0.3", "가".repeat(101)).andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/destinations/classify").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        verify(classifier, never()).classify(anyString());
    }

    @Test
    void limitsPerIp() throws Exception {
        when(classifier.classify(anyString())).thenReturn(null);
        for (int i = 0; i < 5; i++) {
            classify("10.0.0.4", "뭐 하지").andExpect(status().isOk());
        }
        classify("10.0.0.4", "뭐 하지").andExpect(status().isTooManyRequests()).andExpect(jsonPath("$.destination").isEmpty());
    }

    @Test
    void answersNullWhenAiUnavailable() throws Exception {
        when(classifier.classify(anyString())).thenThrow(new AiUnavailableException("quota"));
        classify("10.0.0.5", "공과금").andExpect(status().isOk()).andExpect(jsonPath("$.destination").isEmpty());
    }

    @Test
    void ignoresAnUnknownKeyFromTheAi() throws Exception {
        when(classifier.classify(anyString())).thenReturn("loan");
        classify("10.0.0.6", "대출").andExpect(status().isOk()).andExpect(jsonPath("$.destination").isEmpty());
    }
}
