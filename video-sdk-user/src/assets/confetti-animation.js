// This file will be used to inject the Lottie animation data into the HTML
import confettiAnimation from './gifs/mobile-confetti-blown-up.json';

export const getConfettiHTML = () => {
    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Confetti Animation</title>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/lottie-web/5.12.2/lottie.min.js"></script>
    <style>
        body {
            margin: 0;
            padding: 0;
            background: transparent;
            overflow: hidden;
        }
        #lottie-container {
            width: 100vw;
            height: 100vh;
            background: transparent;
        }
    </style>
</head>
<body>
    <div id="lottie-container"></div>
    <script>
        // Animation data
        const animationData = ${JSON.stringify(confettiAnimation)};
        
        // Initialize Lottie animation
        const animation = lottie.loadAnimation({
            container: document.getElementById('lottie-container'),
            renderer: 'svg',
            loop: false,
            autoplay: true,
            animationData: animationData
        });
        
        // Handle animation events
        animation.addEventListener('complete', function() {
            console.log('Animation completed');
        });
        
        animation.addEventListener('loopComplete', function() {
            console.log('Animation loop completed');
        });
    </script>
</body>
</html>`;
    
    return html;
};
