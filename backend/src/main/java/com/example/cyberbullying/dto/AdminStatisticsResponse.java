package com.example.cyberbullying.dto;

import lombok.Data;
import java.util.List;
import java.util.Map;

@Data
public class AdminStatisticsResponse {
    private long totalUsers;
    private long totalSubmissions;
    private long totalReports;
    private Map<String, Long> categoryDistribution;
    private double bullyingPercentage;
}
