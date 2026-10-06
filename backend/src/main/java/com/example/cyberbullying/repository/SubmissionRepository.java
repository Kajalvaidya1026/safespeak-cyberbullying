package com.example.cyberbullying.repository;

import com.example.cyberbullying.entity.Submission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SubmissionRepository extends JpaRepository<Submission, Long> {
    List<Submission> findAllByUserIdOrderBySubmittedAtDesc(Long userId);
    long count();
    
    @org.springframework.data.jpa.repository.Query("SELECT p.label as label, COUNT(p) as count FROM Prediction p GROUP BY p.label")
    List<Object[]> countByLabel();
}
