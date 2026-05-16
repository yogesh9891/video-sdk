# Quick Start: Deploy on EC2

## Fast Deployment Steps

1. **Configure EC2 Security Group** - Allow ports: 7880 (TCP), 7881 (TCP), 7882 (UDP), 50000-50100 (UDP)

2. **Upload files to EC2:**
   ```bash
   scp -r * ec2-user@YOUR_EC2_IP:/home/ec2-user/video-sdk-docker/
   ```

3. **SSH and deploy:**
   ```bash
   ssh ec2-user@YOUR_EC2_IP
   cd video-sdk-docker
   chmod +x deploy-ec2.sh
   ./deploy-ec2.sh
   ```

4. **Use in your client:**
   ```javascript
   const room = new Room({
     url: 'ws://YOUR_EC2_IP:7880',
     token: 'your-token'
   });
   ```

## Deploy with Subdomain (Recommended)

1. **Configure DNS** - Point your subdomain to EC2 IP (e.g., `livekit.example.com` → `54.123.45.67`)

2. **Deploy with subdomain:**
   ```bash
   export SUBDOMAIN="livekit.example.com"
   ./deploy-ec2.sh
   ```

3. **Use in your client:**
   ```javascript
   const room = new Room({
     url: 'wss://livekit.example.com:7880',  // Use wss:// for secure connection
     token: 'your-token'
   });
   ```

## Manual Setup (if script doesn't work)

### Using IP:
```bash
# Set your EC2 IP
export EC2_PUBLIC_IP="YOUR_EC2_IP"

# Update config
sed -i "s/domain:.*/domain: $EC2_PUBLIC_IP/" livekit.yaml

# Start services
docker-compose up -d
```

### Using Subdomain:
```bash
# Set your subdomain
export LIVEKIT_DOMAIN="livekit.example.com"

# Update config
sed -i "s/domain:.*/domain: livekit.example.com/" livekit.yaml

# Start services
docker-compose up -d
```

## Your WebSocket URLs

**With IP:**
```
ws://YOUR_EC2_IP:7880
```

**With Subdomain:**
```
ws://livekit.example.com:7880
wss://livekit.example.com:7880  (with SSL)
```

See `EC2_DEPLOYMENT.md` for detailed instructions.
See `SUBDOMAIN_SETUP.md` for subdomain and SSL setup.

