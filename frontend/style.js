(function() {
    const css = `
    * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }
    
    :root {
        --primary: #e50914;
        --primary-dark: #b20710;
        --dark: #141414;
        --light: #ffffff;
        --gray: #808080;
        --light-gray: #f5f5f5;
        --success: #46d369;
        --warning: #e87c03;
        --shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
    }
    
    body {
        background-color: var(--dark);
        color: var(--light);
        line-height: 1.6;
        overflow-x: hidden;
    }
    
    .container {
        width: 100%;
        max-width: 1200px;
        margin: 0 auto;
        padding: 0 20px;
    }
    
    /* Header */
    header {
        background: linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0) 100%);
        padding: 20px 0;
        position: fixed;
        width: 100%;
        z-index: 1000;
    }
    
    nav {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    
    .logo {
        font-size: 2rem;
        font-weight: bold;
        color: var(--light);
        text-decoration: none;
    }
    
    .logo span {
        color: var(--primary);
    }
    
    .nav-links {
        display: flex;
        gap: 30px;
    }
    
    .nav-links a {
        color: var(--light);
        text-decoration: none;
        font-weight: 500;
        transition: color 0.3s;
    }
    
    .nav-links a:hover {
        color: var(--primary);
    }
    
    /* Hero */
    .hero {
        height: 100vh;
        background: linear-gradient(rgba(0,0,0,0.7), rgba(0,0,0,0.7)), 
                    url('https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80');
        background-size: cover;
        background-position: center;
        display: flex;
        align-items: center;
        text-align: center;
    }
    
    .hero h1 {
        font-size: 4rem;
        margin-bottom: 20px;
        animation: fadeInUp 1s ease;
    }
    
    .highlight {
        color: var(--primary);
    }
    
    .subtitle {
        font-size: 1.5rem;
        margin-bottom: 40px;
        color: var(--gray);
        animation: fadeInUp 1s ease 0.2s both;
    }
    
    .cta-button {
        display: inline-block;
        background: var(--primary);
        color: white;
        padding: 15px 40px;
        font-size: 1.2rem;
        text-decoration: none;
        border-radius: 5px;
        transition: background 0.3s, transform 0.3s;
        animation: fadeInUp 1s ease 0.4s both;
    }
    
    .cta-button:hover {
        background: var(--primary-dark);
        transform: translateY(-3px);
    }
    
    /* Warning */
    .warning-section {
        padding: 60px 0;
        background: linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%);
    }
    
    .warning-box {
        background: rgba(232, 124, 3, 0.1);
        border-right: 5px solid var(--warning);
        padding: 30px;
        border-radius: 10px;
        box-shadow: var(--shadow);
    }
    
    .warning-box h2 {
        color: var(--warning);
        margin-bottom: 20px;
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .warning-box ul {
        list-style: none;
    }
    
    .warning-box li {
        margin-bottom: 15px;
        padding-right: 10px;
        display: flex;
        align-items: center;
        gap: 15px;
    }
    
    .warning-box .fa-times {
        color: #ff4444;
    }
    
    .warning-box .fa-check {
        color: var(--success);
    }
    
    /* Offers */
    .offers {
        padding: 100px 0;
    }
    
    .section-title {
        text-align: center;
        font-size: 2.5rem;
        margin-bottom: 60px;
        position: relative;
    }
    
    .section-title::after {
        content: '';
        position: absolute;
        bottom: -15px;
        right: 50%;
        transform: translateX(50%);
        width: 100px;
        height: 4px;
        background: var(--primary);
    }
    
    .offers-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: 30px;
    }
    
    .offer-card {
        background: linear-gradient(145deg, #1a1a1a, #2a2a2a);
        border-radius: 15px;
        padding: 30px;
        box-shadow: var(--shadow);
        transition: transform 0.3s, box-shadow 0.3s;
        position: relative;
        overflow: hidden;
    }
    
    .offer-card:hover {
        transform: translateY(-10px);
        box-shadow: 0 20px 40px rgba(0,0,0,0.4);
    }
    
    .highlight-card {
        border: 2px solid var(--primary);
        transform: scale(1.05);
    }
    
    .offer-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 30px;
    }
    
    .offer-header h3 {
        font-size: 2rem;
    }
    
    .badge {
        background: var(--gray);
        color: white;
        padding: 5px 15px;
        border-radius: 20px;
        font-size: 0.9rem;
    }
    
    .badge.best {
        background: var(--success);
    }
    
    .offer-details {
        margin-bottom: 30px;
    }
    
    .offer-details p {
        margin-bottom: 15px;
        display: flex;
        align-items: center;
        gap: 10px;
        color: var(--gray);
    }
    
    .offer-price {
        text-align: center;
        margin-bottom: 30px;
    }
    
    .price {
        font-size: 2.5rem;
        font-weight: bold;
        color: var(--light);
    }
    
    .order-btn {
        width: 100%;
        background: var(--primary);
        color: white;
        border: none;
        padding: 15px;
        font-size: 1.1rem;
        border-radius: 8px;
        cursor: pointer;
        transition: background 0.3s;
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 10px;
    }
    
    .order-btn:hover {
        background: var(--primary-dark);
    }
    
    /* How It Works */
    .how {
        padding: 100px 0;
        background: linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 100%);
    }
    
    .steps {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 40px;
        margin-top: 50px;
    }
    
    .step {
        text-align: center;
        padding: 30px;
        background: rgba(255,255,255,0.05);
        border-radius: 10px;
        transition: transform 0.3s;
    }
    
    .step:hover {
        transform: translateY(-5px);
    }
    
    .step-number {
        width: 60px;
        height: 60px;
        background: var(--primary);
        color: white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.5rem;
        font-weight: bold;
        margin: 0 auto 20px;
    }
    
    /* Footer */
    footer {
        background: #000;
        padding: 60px 0 30px;
    }
    
    .footer-content {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: 40px;
        margin-bottom: 40px;
    }
    
    .footer-section h3 {
        color: var(--primary);
        margin-bottom: 20px;
        font-size: 1.5rem;
    }
    
    .footer-section a {
        color: var(--light);
        text-decoration: none;
        transition: color 0.3s;
    }
    
    .footer-section a:hover {
        color: var(--primary);
    }
    
    .social {
        display: flex;
        gap: 15px;
        margin-top: 20px;
    }
    
    .social a {
        width: 40px;
        height: 40px;
        background: #333;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.3s;
    }
    
    .social a:hover {
        background: var(--primary);
    }
    
    .copyright {
        text-align: center;
        padding-top: 30px;
        border-top: 1px solid #333;
        color: var(--gray);
    }
    
    /* Animations */
    @keyframes fadeInUp {
        from {
            opacity: 0;
            transform: translateY(30px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
    
    /* Responsive */
    @media (max-width: 768px) {
        .hero h1 {
            font-size: 2.5rem;
        }
        
        .subtitle {
            font-size: 1.2rem;
        }
        
        .nav-links {
            display: none;
        }
        
        .highlight-card {
            transform: none;
        }
        
        .steps {
            grid-template-columns: 1fr;
        }
    }
    
    @media (max-width: 480px) {
        .hero h1 {
            font-size: 2rem;
        }
        
        .offers-grid {
            grid-template-columns: 1fr;
        }
        
        .container {
            padding: 0 15px;
        }
    }
    `;
    
    document.getElementById('main-style').textContent = css;
})();