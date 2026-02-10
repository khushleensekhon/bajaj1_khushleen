const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const app = express();
app.use(express.json());

// IMPORTANT: Replace with your Chitkara University email
const OFFICIAL_EMAIL = "khushleen2040.be23@chitkara.edu.in";

// Initialize Google Gemini AI (if API key is provided)
let genAI = null;
if (process.env.GEMINI_API_KEY) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
}

// ===== UTILITY FUNCTIONS =====

// Generate Fibonacci series up to n terms
function generateFibonacci(n) {
    if (!Number.isInteger(n) || n < 0) {
        throw new Error('Fibonacci input must be a non-negative integer');
    }
    if (n === 0) return [];
    if (n === 1) return [0];
    
    const fib = [0, 1];
    for (let i = 2; i < n; i++) {
        fib.push(fib[i - 1] + fib[i - 2]);
    }
    return fib;
}

// Check if a number is prime
function isPrime(num) {
    if (num <= 1) return false;
    if (num <= 3) return true;
    if (num % 2 === 0 || num % 3 === 0) return false;
    
    for (let i = 5; i * i <= num; i += 6) {
        if (num % i === 0 || num % (i + 2) === 0) return false;
    }
    return true;
}

// Filter prime numbers from array
function filterPrimes(arr) {
    if (!Array.isArray(arr)) {
        throw new Error('Prime input must be an array');
    }
    if (arr.length === 0) {
        throw new Error('Prime array cannot be empty');
    }
    
    for (let num of arr) {
        if (!Number.isInteger(num)) {
            throw new Error('All elements must be integers');
        }
    }
    
    return arr.filter(num => isPrime(num));
}

// Calculate GCD of two numbers
function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
        let temp = b;
        b = a % b;
        a = temp;
    }
    return a;
}

// Calculate HCF (GCD) of array
function calculateHCF(arr) {
    if (!Array.isArray(arr)) {
        throw new Error('HCF input must be an array');
    }
    if (arr.length === 0) {
        throw new Error('HCF array cannot be empty');
    }
    
    for (let num of arr) {
        if (!Number.isInteger(num) || num <= 0) {
            throw new Error('All elements must be positive integers');
        }
    }
    
    let result = arr[0];
    for (let i = 1; i < arr.length; i++) {
        result = gcd(result, arr[i]);
    }
    return result;
}

// Calculate LCM of two numbers
function lcm(a, b) {
    return Math.abs(a * b) / gcd(a, b);
}

// Calculate LCM of array
function calculateLCM(arr) {
    if (!Array.isArray(arr)) {
        throw new Error('LCM input must be an array');
    }
    if (arr.length === 0) {
        throw new Error('LCM array cannot be empty');
    }
    
    for (let num of arr) {
        if (!Number.isInteger(num) || num <= 0) {
            throw new Error('All elements must be positive integers');
        }
    }
    
    let result = arr[0];
    for (let i = 1; i < arr.length; i++) {
        result = lcm(result, arr[i]);
    }
    return result;
}

// AI Query Handler
async function handleAIQuery(question) {
    if (typeof question !== 'string' || question.trim() === '') {
        throw new Error('AI input must be a non-empty string');
    }
    
    // Security: Limit question length
    if (question.length > 500) {
        throw new Error('Question too long. Maximum 500 characters allowed');
    }
    
    if (!genAI) {
        throw new Error('AI service not configured. Please set GEMINI_API_KEY environment variable');
    }
    
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        const prompt = `Answer the following question with a single word or very short phrase (maximum 3 words). Be concise and direct:\n\n${question}`;
        
        const result = await model.generateContent(prompt);
        const response = await result.response;
        let text = response.text().trim();
        
        // Extract first word/phrase if response is too long
        const words = text.split(/\s+/);
        if (words.length > 3) {
            text = words.slice(0, 3).join(' ');
        }
        
        // Remove any punctuation at the end
        text = text.replace(/[.,!?;:]$/, '');
        
        return text;
    } catch (error) {
        console.error('AI Error:', error);
        throw new Error('AI service temporarily unavailable');
    }
}

// ===== API ENDPOINTS =====

// POST /bfhl
app.post('/bfhl', async (req, res) => {
    try {
        // Input validation
        if (!req.body || typeof req.body !== 'object') {
            return res.status(400).json({
                is_success: false,
                error: 'Invalid request body'
            });
        }
        
        const keys = Object.keys(req.body);
        
        // Check for exactly one key
        if (keys.length === 0) {
            return res.status(400).json({
                is_success: false,
                error: 'Request body cannot be empty'
            });
        }
        
        if (keys.length > 1) {
            return res.status(400).json({
                is_success: false,
                error: 'Request must contain exactly one key'
            });
        }
        
        const key = keys[0];
        const value = req.body[key];
        
        let data;
        
        // Process based on key
        switch (key) {
            case 'fibonacci':
                data = generateFibonacci(value);
                break;
                
            case 'prime':
                data = filterPrimes(value);
                break;
                
            case 'lcm':
                data = calculateLCM(value);
                break;
                
            case 'hcf':
                data = calculateHCF(value);
                break;
                
            case 'AI':
                data = await handleAIQuery(value);
                break;
                
            default:
                return res.status(400).json({
                    is_success: false,
                    error: `Invalid key: ${key}. Allowed keys: fibonacci, prime, lcm, hcf, AI`
                });
        }
        
        // Success response
        res.status(200).json({
            is_success: true,
            official_email: OFFICIAL_EMAIL,
            data: data
        });
        
    } catch (error) {
        console.error('Error:', error.message);
        res.status(400).json({
            is_success: false,
            error: error.message
        });
    }
});

// GET /health
app.get('/health', (req, res) => {
    res.status(200).json({
        is_success: true,
        official_email: OFFICIAL_EMAIL
    });
});

// Handle 404 for undefined routes
app.use((req, res) => {
    res.status(404).json({
        is_success: false,
        error: 'Route not found'
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Unexpected error:', err);
    res.status(500).json({
        is_success: false,
        error: 'Internal server error'
    });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`GET  /health - Health check endpoint`);
    console.log(`POST /bfhl   - Main API endpoint`);
    if (!process.env.GEMINI_API_KEY) {
        console.warn('GEMINI_API_KEY not set. AI functionality will not work.');
    }
});