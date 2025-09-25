class QuoteGenerator {
    constructor() {
        this.currentQuote = '';
        this.currentAuthor = '';
        this.isLoading = false;
        this.selectedMood = 'random';
        
        // DOM elements
        this.quoteElement = document.getElementById('quote');
        this.authorElement = document.getElementById('quoteAuthor');
        this.newQuoteBtn = document.getElementById('newQuoteBtn');
        this.copyBtn = document.getElementById('copyBtn');
        this.tweetBtn = document.getElementById('tweetBtn');
        this.apiSelector = document.getElementById('apiSelector');
        this.loadingElement = document.getElementById('loading');
        this.errorElement = document.getElementById('error');
        this.quoteContent = document.querySelector('.quote-content');
        this.moodButtons = document.querySelectorAll('.mood-btn');
        
        // Mood-based quote keywords
        this.moodKeywords = {
            sad: ['hope', 'strength', 'courage', 'perseverance', 'resilience'],
            happy: ['joy', 'happiness', 'success', 'achievement', 'celebration'],
            stressed: ['peace', 'calm', 'patience', 'mindfulness', 'balance'],
            motivated: ['success', 'achievement', 'goals', 'determination', 'ambition'],
            tired: ['rest', 'energy', 'renewal', 'strength', 'recovery'],
            random: []
        };
        
        this.initializeEventListeners();
    }
    
    initializeEventListeners() {
        this.newQuoteBtn.addEventListener('click', () => this.getNewQuote());
        this.copyBtn.addEventListener('click', () => this.copyQuote());
        this.tweetBtn.addEventListener('click', () => this.shareOnTwitter());
        this.apiSelector.addEventListener('change', () => this.getNewQuote());
        
        // Mood button listeners
        this.moodButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.selectMood(e.target.dataset.mood);
                this.getNewQuote();
            });
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === ' ' && !this.isLoading) {
                e.preventDefault();
                this.getNewQuote();
            } else if (e.ctrlKey && e.key === 'c') {
                e.preventDefault();
                this.copyQuote();
            }
        });
    }
    
    async getNewQuote() {
        if (this.isLoading) return;
        
        this.setLoading(true);
        this.hideError();
        
        try {
            const selectedAPI = this.apiSelector.value;
            let quoteData;
            
            if (selectedAPI === 'dummyjson') {
                quoteData = await this.fetchFromDummyJSON();
            } else {
                quoteData = await this.fetchFromQuotable();
            }
            
            this.displayQuote(quoteData.quote, quoteData.author);
            
        } catch (error) {
            console.error('Error fetching quote:', error);
            this.showError('Failed to fetch quote. Please check your internet connection and try again.');
        } finally {
            this.setLoading(false);
        }
    }
    
    async fetchFromDummyJSON() {
        const response = await fetch('https://dummyjson.com/quotes/random');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        return {
            quote: data.quote,
            author: data.author
        };
    }
    
    async fetchFromQuotable() {
        let url = 'https://api.quotable.io/random';
        
        // Add mood-based tags if available
        if (this.selectedMood !== 'random' && this.moodKeywords[this.selectedMood].length > 0) {
            const keywords = this.moodKeywords[this.selectedMood];
            const randomKeyword = keywords[Math.floor(Math.random() * keywords.length)];
            url += `?tags=${randomKeyword}`;
        }
        
        const response = await fetch(url);
        
        if (!response.ok) {
            // Fallback to random quote if tagged search fails
            const fallbackResponse = await fetch('https://api.quotable.io/random');
            if (!fallbackResponse.ok) {
                throw new Error(`HTTP error! status: ${fallbackResponse.status}`);
            }
            const fallbackData = await fallbackResponse.json();
            return {
                quote: fallbackData.content,
                author: fallbackData.author
            };
        }
        
        const data = await response.json();
        return {
            quote: data.content,
            author: data.author
        };
    }
    
    selectMood(mood) {
        this.selectedMood = mood;
        
        // Update button states
        this.moodButtons.forEach(btn => {
            btn.classList.remove('selected');
            if (btn.dataset.mood === mood) {
                btn.classList.add('selected');
            }
        });
    }
    
    displayQuote(quote, author) {
        // Clean up the quote text
        const cleanQuote = quote.replace(/^["']|["']$/g, '').trim();
        const cleanAuthor = author === 'Unknown' ? 'Anonymous' : author;
        
        this.currentQuote = cleanQuote;
        this.currentAuthor = cleanAuthor;
        
        // Add animation
        this.quoteContent.classList.remove('animate');
        
        // Update content
        this.quoteElement.textContent = cleanQuote;
        this.authorElement.textContent = `- ${cleanAuthor}`;
        
        // Trigger animation
        setTimeout(() => {
            this.quoteContent.classList.add('animate');
        }, 50);
        
        // Update button text
        this.updateButtonText();
    }
    
    updateButtonText() {
        const icon = this.newQuoteBtn.querySelector('i');
        const textSpan = this.newQuoteBtn.querySelector('span') || this.newQuoteBtn;
        
        if (!this.newQuoteBtn.querySelector('span')) {
            const text = this.newQuoteBtn.textContent.replace('', '').trim();
            this.newQuoteBtn.innerHTML = `<i class="fas fa-refresh"></i><span>${text}</span>`;
        }
        
        const span = this.newQuoteBtn.querySelector('span');
        span.textContent = 'Another Quote';
    }
    
    async copyQuote() {
        if (!this.currentQuote) {
            this.showError('No quote to copy!');
            return;
        }
        
        const textToCopy = `"${this.currentQuote}" - ${this.currentAuthor}`;
        
        try {
            await navigator.clipboard.writeText(textToCopy);
            this.showCopySuccess();
        } catch (error) {
            // Fallback for older browsers
            this.fallbackCopyTextToClipboard(textToCopy);
        }
    }
    
    fallbackCopyTextToClipboard(text) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.top = '0';
        textArea.style.left = '0';
        textArea.style.position = 'fixed';
        
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
            document.execCommand('copy');
            this.showCopySuccess();
        } catch (error) {
            this.showError('Failed to copy quote');
        }
        
        document.body.removeChild(textArea);
    }
    
    showCopySuccess() {
        const originalIcon = this.copyBtn.innerHTML;
        this.copyBtn.innerHTML = '<i class="fas fa-check"></i>';
        this.copyBtn.style.background = '#48bb78';
        this.copyBtn.style.color = 'white';
        this.copyBtn.style.borderColor = '#48bb78';
        
        setTimeout(() => {
            this.copyBtn.innerHTML = originalIcon;
            this.copyBtn.style.background = '';
            this.copyBtn.style.color = '';
            this.copyBtn.style.borderColor = '';
        }, 2000);
    }
    
    shareOnTwitter() {
        if (!this.currentQuote) {
            this.showError('No quote to share!');
            return;
        }
        
        const tweetText = `"${this.currentQuote}" - ${this.currentAuthor}`;
        const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
        
        window.open(tweetUrl, '_blank', 'width=550,height=420');
    }
    
    setLoading(loading) {
        this.isLoading = loading;
        
        if (loading) {
            this.loadingElement.classList.add('show');
            this.newQuoteBtn.disabled = true;
            this.newQuoteBtn.style.opacity = '0.6';
        } else {
            this.loadingElement.classList.remove('show');
            this.newQuoteBtn.disabled = false;
            this.newQuoteBtn.style.opacity = '1';
        }
    }
    
    showError(message) {
        const errorMessage = document.getElementById('errorMessage');
        errorMessage.textContent = message;
        this.errorElement.classList.add('show');
        
        // Auto-hide error after 5 seconds
        setTimeout(() => {
            this.hideError();
        }, 5000);
    }
    
    hideError() {
        this.errorElement.classList.remove('show');
    }
    
    // Initialize with a welcome quote
    init() {
        // Set initial welcome message
        this.displayQuote(
            "Welcome! Choose your mood above and get personalized inspirational quotes.",
            "Quote Generator"
        );
        
        // Set default mood selection
        this.selectMood('random');
    }
}

// Initialize the quote generator when the page loads
document.addEventListener('DOMContentLoaded', () => {
    const quoteGenerator = new QuoteGenerator();
    quoteGenerator.init();
    
    // Add some helpful tooltips
    const tooltips = {
        'copyBtn': 'Copy quote to clipboard (Ctrl+C)',
        'tweetBtn': 'Share quote on Twitter',
        'newQuoteBtn': 'Get new random quote (Spacebar)'
    };
    
    Object.entries(tooltips).forEach(([id, text]) => {
        const element = document.getElementById(id);
        if (element && !element.getAttribute('title')) {
            element.setAttribute('title', text);
        }
    });
});

// Add some fun Easter eggs
let clickCount = 0;
document.addEventListener('click', () => {
    clickCount++;
    if (clickCount === 50) {
        console.log('🎉 Wow! You really love quotes! Here\'s a special one for you:');
        console.log('"The only way to do great work is to love what you do." - Steve Jobs');
    }
});

// Service Worker registration for offline functionality (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then((registration) => {
                console.log('SW registered: ', registration);
            })
            .catch((registrationError) => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}