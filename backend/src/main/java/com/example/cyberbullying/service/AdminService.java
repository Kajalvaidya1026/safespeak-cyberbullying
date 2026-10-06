package com.example.cyberbullying.service;

import com.example.cyberbullying.dto.AdminStatisticsResponse;
import com.example.cyberbullying.repository.ReportRepository;
import com.example.cyberbullying.repository.SubmissionRepository;
import com.example.cyberbullying.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final SubmissionRepository submissionRepository;
    private final ReportRepository reportRepository;

    public AdminStatisticsResponse getStatistics() {
        AdminStatisticsResponse stats = new AdminStatisticsResponse();
        
        stats.setTotalUsers(userRepository.count());
        stats.setTotalSubmissions(submissionRepository.count());
        stats.setTotalReports(reportRepository.count());
        
        List<Object[]> labelCounts = submissionRepository.countByLabel();
        Map<String, Long> categoryDistribution = new HashMap<>();
        long bullyingCount = 0;
        long totalPredictions = 0;
        
        for (Object[] row : labelCounts) {
            String label = (String) row[0];
            Long count = (Long) row[1];
            categoryDistribution.put(label, count);
            
            totalPredictions += count;
            if ("BULLYING".equalsIgnoreCase(label) || "HATE_SPEECH".equalsIgnoreCase(label) || "THREAT".equalsIgnoreCase(label)) {
                bullyingCount += count;
            }
        }
        
        stats.setCategoryDistribution(categoryDistribution);
        
        if (totalPredictions > 0) {
            stats.setBullyingPercentage((double) bullyingCount / totalPredictions * 100);
        } else {
            stats.setBullyingPercentage(0.0);
        }
        
        return stats;
    }
}
