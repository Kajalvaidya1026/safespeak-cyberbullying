package com.example.cyberbullying.service;

import com.example.cyberbullying.client.MlServiceClient;
import com.example.cyberbullying.dto.SubmissionRequest;
import com.example.cyberbullying.dto.SubmissionResponse;
import com.example.cyberbullying.entity.Submission;
import com.example.cyberbullying.entity.User;
import com.example.cyberbullying.enums.ProcessingStatus;
import com.example.cyberbullying.repository.SubmissionRepository;
import com.example.cyberbullying.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class SubmissionServiceTest {

    @Mock
    private SubmissionRepository submissionRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private MlServiceClient mlServiceClient;

    @InjectMocks
    private SubmissionService submissionService;

    private User testUser;
    private Submission testSubmission;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(submissionService, "autoThreshold", 0.80);
        ReflectionTestUtils.setField(submissionService, "reviewThreshold", 0.60);

        testUser = new User();
        testUser.setId(1L);
        testUser.setEmail("test@example.com");

        testSubmission = new Submission();
        testSubmission.setId(100L);
        testSubmission.setUser(testUser);
        testSubmission.setOriginalText("Hello world");
    }

    @Test
    void testProcessSubmissionSuccess() {
        SubmissionRequest request = new SubmissionRequest();
        request.setText("Hello world");
        request.setLanguage("en");

        MlServiceClient.MlResponse mlResponse = new MlServiceClient.MlResponse();
        mlResponse.setLanguage("en");
        mlResponse.setLabel("SAFE");
        mlResponse.setConfidence(0.95);
        mlResponse.setModelVersion("v1");

        when(userRepository.findByEmail(anyString())).thenReturn(Optional.of(testUser));
        when(submissionRepository.save(any(Submission.class))).thenReturn(testSubmission);
        when(mlServiceClient.predict(any(MlServiceClient.MlRequest.class))).thenReturn(mlResponse);

        SubmissionResponse response = submissionService.processSubmission(request, "test@example.com");

        assertNotNull(response);
        assertEquals("SAFE", response.getLabel());
        assertEquals(0.95, response.getConfidenceScore());
        assertEquals("LOW", response.getSeverity());
        assertFalse(response.getRequiresReview());
        verify(submissionRepository, times(2)).save(any(Submission.class));
    }

    @Test
    void testProcessSubmissionNeedsReview() {
        SubmissionRequest request = new SubmissionRequest();
        request.setText("Uncertain text");
        request.setLanguage("en");

        MlServiceClient.MlResponse mlResponse = new MlServiceClient.MlResponse();
        mlResponse.setLanguage("en");
        mlResponse.setLabel("OFFENSIVE");
        mlResponse.setConfidence(0.65); // Below autoThreshold 0.80, above reviewThreshold 0.60
        mlResponse.setModelVersion("v1");

        when(userRepository.findByEmail(anyString())).thenReturn(Optional.of(testUser));
        when(submissionRepository.save(any(Submission.class))).thenReturn(testSubmission);
        when(mlServiceClient.predict(any(MlServiceClient.MlRequest.class))).thenReturn(mlResponse);

        SubmissionResponse response = submissionService.processSubmission(request, "test@example.com");

        assertNotNull(response);
        assertEquals("OFFENSIVE", response.getLabel());
        assertEquals("MEDIUM", response.getSeverity());
        assertTrue(response.getRequiresReview());
    }

    @Test
    void testProcessSubmissionFailedMl() {
        SubmissionRequest request = new SubmissionRequest();
        request.setText("Fail text");

        when(userRepository.findByEmail(anyString())).thenReturn(Optional.of(testUser));
        when(submissionRepository.save(any(Submission.class))).thenReturn(testSubmission);
        when(mlServiceClient.predict(any(MlServiceClient.MlRequest.class))).thenThrow(new RuntimeException("ML offline"));

        assertThrows(RuntimeException.class, () -> submissionService.processSubmission(request, "test@example.com"));
        
        // Ensure status was updated to FAILED and saved
        verify(submissionRepository, times(2)).save(any(Submission.class));
    }
}
