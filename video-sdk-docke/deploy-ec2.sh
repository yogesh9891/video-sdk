#!/bin/bash

# EC2 Deployment Script for LiveKit Video SDK
# This script helps deploy your LiveKit server on EC2 with WebSocket support
# Supports both IP address and subdomain/domain configuration

set -e

echo "🚀 LiveKit EC2 Deployment Script"
echo "=================================="

# Check if subdomain/domain is provided
if [ -n "$SUBDOMAIN" ]; then
    DOMAIN_OR_IP="$SUBDOMAIN"
    USE_SSL="true"
    PROTOCOL="wss"
    echo "✅ Using subdomain/domain: $SUBDOMAIN"
elif [ -n "$DOMAIN" ]; then
    DOMAIN_OR_IP="$DOMAIN"
    USE_SSL="true"
    PROTOCOL="wss"
    echo "✅ Using domain: $DOMAIN"
else
    # Get EC2 public IP
    if [ -z "$EC2_PUBLIC_IP" ]; then
        echo "📡 Detecting EC2 public IP address..."
        EC2_PUBLIC_IP=$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || echo "")
        
        if [ -z "$EC2_PUBLIC_IP" ]; then
            echo "⚠️  Could not auto-detect EC2 public IP."
            echo ""
            echo "Choose deployment option:"
            echo "1) Use IP address"
            echo "2) Use subdomain/domain (recommended for production)"
            read -p "Enter choice (1 or 2): " choice
            
            if [ "$choice" = "2" ]; then
                read -p "Enter your subdomain/domain (e.g., livekit.example.com): " SUBDOMAIN
                DOMAIN_OR_IP="$SUBDOMAIN"
                USE_SSL="true"
                PROTOCOL="wss"
            else
                read -p "Please enter your EC2 instance's public IP address: " EC2_PUBLIC_IP
                DOMAIN_OR_IP="$EC2_PUBLIC_IP"
                USE_SSL="false"
                PROTOCOL="ws"
            fi
        else
            echo "✅ Detected EC2 public IP: $EC2_PUBLIC_IP"
            DOMAIN_OR_IP="$EC2_PUBLIC_IP"
            USE_SSL="false"
            PROTOCOL="ws"
        fi
    else
        DOMAIN_OR_IP="$EC2_PUBLIC_IP"
        USE_SSL="false"
        PROTOCOL="ws"
    fi
fi

# Export for docker-compose
export EC2_PUBLIC_IP="${EC2_PUBLIC_IP:-$DOMAIN_OR_IP}"
export LIVEKIT_DOMAIN="$DOMAIN_OR_IP"
export USE_SSL="$USE_SSL"

# Update livekit.yaml with the domain/IP
echo "📝 Updating livekit.yaml with domain/IP: $DOMAIN_OR_IP"
sed -i.bak "s/domain:.*/domain: $DOMAIN_OR_IP/" livekit.yaml

# Check if Docker and Docker Compose are installed
echo "🔍 Checking prerequisites..."
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Start services
echo "🐳 Starting Docker containers..."
docker-compose down 2>/dev/null || true
docker-compose up -d

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📋 Configuration Summary:"
if [ "$USE_SSL" = "true" ]; then
    echo "   - WebSocket URL: ${PROTOCOL}://${DOMAIN_OR_IP}:7880"
    echo "   - HTTP URL: https://${DOMAIN_OR_IP}:7880"
    echo "   - Domain: $DOMAIN_OR_IP"
    echo ""
    echo "⚠️  SSL/TLS Configuration:"
    echo "   - Make sure SSL certificates are configured in livekit.yaml"
    echo "   - Update cert_file and key_file paths in livekit.yaml"
    echo "   - Or use a reverse proxy (nginx/traefik) for SSL termination"
else
    echo "   - WebSocket URL: ${PROTOCOL}://${DOMAIN_OR_IP}:7880"
    echo "   - HTTP URL: http://${DOMAIN_OR_IP}:7880"
fi
echo "   - RTC Ports: 50000-50100 (UDP)"
echo ""
echo "🔒 Security Checklist:"
echo "   1. Ensure EC2 Security Group allows inbound traffic on:"
echo "      - Port 7880 (TCP) - WebSocket/HTTP"
echo "      - Port 7881 (TCP) - RTC TCP"
echo "      - Port 7882 (UDP) - RTC UDP"
echo "      - Ports 50000-50100 (UDP) - WebRTC media"
if [ "$USE_SSL" = "true" ]; then
    echo "   2. Configure DNS: Point $DOMAIN_OR_IP to your EC2 IP address"
    echo "   3. Set up SSL certificates for secure connections (wss://)"
    echo "   4. Update your client applications to use: ${PROTOCOL}://${DOMAIN_OR_IP}:7880"
else
    echo "   2. For production, consider using a subdomain with SSL/TLS"
    echo "   3. Update your client applications to use: ${PROTOCOL}://${DOMAIN_OR_IP}:7880"
fi
echo ""
echo "📊 To view logs: docker-compose logs -f livekit"
echo "🛑 To stop: docker-compose down"

