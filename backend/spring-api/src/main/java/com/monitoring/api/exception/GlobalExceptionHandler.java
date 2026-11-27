package com.monitoring.api.exception;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.authorization.AuthorizationDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;


@RestControllerAdvice 
public class GlobalExceptionHandler {

    // Creates a logger with the class name as a tag to print hidden server crashes back to the terminal
    private final static Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // Handle validation errors (400)
    @ExceptionHandler (MethodArgumentNotValidException.class)
    public ProblemDetail handleValidationErrors(MethodArgumentNotValidException ex) {
        
        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Validation failed!");
        problemDetail.setTitle("Invalid request!");
        
        Map<String, String> errors = new LinkedHashMap<>();

        ex.getBindingResult().getFieldErrors().forEach(error ->
            errors.putIfAbsent(error.getField(), error.getDefaultMessage()) // Keeps the first error message if a field fails multiple validation rules
        );

        problemDetail.setProperty("errors", errors);
        return problemDetail;
    }

    // Handle resource not found (404)
    @ExceptionHandler (ResourceNotFoundException.class)
    public ProblemDetail handleNotFound(ResourceNotFoundException ex) {
        
        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(
            HttpStatus.NOT_FOUND,
            ex.getMessage() != null ? ex.getMessage() : "Resource not found"
        );

        problemDetail.setTitle("Resource not found");
        return problemDetail;
    }

    // Handle Internal Server Erorr (500)
    @ExceptionHandler (Exception.class)
    public ProblemDetail handleGeneral(Exception ex) {

        log.error("Error: ", ex);
        return ProblemDetail.forStatusAndDetail(
            HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected error occured");
    }
    
    // Handle Method level authorization denied error (403)
    @ExceptionHandler(AuthorizationDeniedException.class)
        public ProblemDetail handleAuthorizationDenied(AuthorizationDeniedException ex) {

        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
            HttpStatus.FORBIDDEN,
            "You don't have permission to access this resource"
        );

        problem.setTitle("Access Denied");

        return problem;
    }

}
