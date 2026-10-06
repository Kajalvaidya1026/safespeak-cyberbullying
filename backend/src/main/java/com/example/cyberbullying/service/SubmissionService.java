package com.example.cyberbullying.service;

import com.example.cyberbullying.client.MlServiceClient;
import com.example.cyberbullying.dto.SubmissionRequest;
import com.example.cyberbullying.dto.SubmissionResponse;
import com.example.cyberbullying.entity.Prediction;
import com.example.cyberbullying.entity.Submission;
import com.example.cyberbullying.entity.User;
import com.example.cyberbullying.enums.ProcessingStatus;
import com.example.cyberbullying.repository.SubmissionRepository;
import com.example.cyberbullying.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

import feign.FeignException;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class SubmissionService {

    private final SubmissionRepository submissionRepository;
    private final UserRepository userRepository;
    private final MlServiceClient mlServiceClient;

    @Value("${moderation.confidence.auto-threshold:0.80}")
    private Double autoThreshold;

    @Value("${moderation.confidence.review-threshold:0.60}")
    private Double reviewThreshold;

    public SubmissionResponse processSubmission(SubmissionRequest request, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Submission submission = new Submission();
        submission.setUser(user);
        submission.setOriginalText(request.getText());
        submission.setProcessingStatus(ProcessingStatus.PROCESSING);
        submission = submissionRepository.save(submission);

        try {
            // Call ML Service
            MlServiceClient.MlRequest mlRequest = new MlServiceClient.MlRequest();
            mlRequest.setText(request.getText());
            mlRequest.setLanguage(request.getLanguage());

            MlServiceClient.MlResponse mlResponse = mlServiceClient.predict(mlRequest);

            submission.setDetectedLanguage(mlResponse.getLanguage());
            submission.setProcessingStatus(ProcessingStatus.COMPLETED);

            Prediction prediction = new Prediction();
            prediction.setSubmission(submission);
            prediction.setLabel(mlResponse.getLabel());
            prediction.setConfidenceScore(mlResponse.getConfidence());
            prediction.setModelVersion(mlResponse.getModelVersion());

            // Determine if review is required
            if (mlResponse.getConfidence() < autoThreshold) {
                prediction.setIsReviewed(false); // Needs review
            } else {
                prediction.setIsReviewed(true); // Auto accepted
            }

            submission.setPrediction(prediction);
            submission = submissionRepository.save(submission);

            return mapToResponse(submission);

        } catch (FeignException.BadRequest e) {
            submission.setProcessingStatus(ProcessingStatus.FAILED);
            submissionRepository.save(submission);
            String message = "Language mismatch. Please select the correct language.";
            if (e.contentUTF8() != null && e.contentUTF8().contains("Language mismatch")) {
                message = "Language mismatch. Please select the correct language or use Auto Detect.";
            }
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        } catch (Exception e) {
            submission.setProcessingStatus(ProcessingStatus.FAILED);
            submissionRepository.save(submission);
            throw new RuntimeException("Failed to process text with ML service", e);
        }
    }

    public List<SubmissionResponse> getUserSubmissions(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        return submissionRepository.findAllByUserIdOrderBySubmittedAtDesc(user.getId())
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public SubmissionResponse getSubmission(Long id, String email) {
        Submission submission = submissionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Submission not found"));
        
        // Security check
        if (!submission.getUser().getEmail().equals(email)) {
            // You might want to allow ADMIN/MODERATOR to view as well, but for now simple check
            throw new RuntimeException("Not authorized to view this submission");
        }
        
        return mapToResponse(submission);
    }

    private SubmissionResponse mapToResponse(Submission submission) {
        SubmissionResponse response = new SubmissionResponse();
        response.setId(submission.getId());
        response.setOriginalText(submission.getOriginalText());
        response.setDetectedLanguage(submission.getDetectedLanguage());
        response.setProcessingStatus(submission.getProcessingStatus());
        response.setSubmittedAt(submission.getSubmittedAt());

        if (submission.getPrediction() != null) {
            Prediction p = submission.getPrediction();
            response.setLabel(p.getLabel());
            response.setConfidenceScore(p.getConfidenceScore());
            
            if (p.getConfidenceScore() >= autoThreshold) {
                response.setSeverity(p.getLabel().equals("SAFE") ? "LOW" : "HIGH");
                response.setRequiresReview(false);
            } else if (p.getConfidenceScore() >= reviewThreshold) {
                response.setSeverity("MEDIUM");
                response.setRequiresReview(true);
            } else {
                response.setSeverity("UNCERTAIN");
                response.setRequiresReview(true);
            }
        }
        return response;
    }
}
