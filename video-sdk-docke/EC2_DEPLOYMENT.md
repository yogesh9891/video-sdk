# EC2 Deployment Guide for LiveKit Video SDK

This guide will help you deploy your LiveKit video SDK project on an EC2 instance with WebSocket support using IP address.

## Prerequisites

1. **EC2 Instance** running Ubuntu 20.04+ or Amazon Linux 2
2. **Docker** and **Docker Compose** installed on the EC2 instance
3. **Security Group** configured to allow necessary ports

## Step 1: Configure EC2 Security Group

Your EC2 Security Group must allow inbound traffic on the following ports:

| Port | Protocol | Description |
|------|----------|-------------|
| 7880 | TCP | WebSocket/HTTP server |
| 7881 | TCP | RTC TCP port |
| 7882 | UDP | RTC UDP port |
| 50000-50100 | UDP | WebRTC media ports |

### AWS Console Steps:
1. Go to EC2 → Security Groups
2. Select your instance's security group
3. Add Inbound Rules:
   - Type: Custom TCP, Port: 7880, Source: 0.0.0.0/0
   - Type: Custom TCP, Port: 7881, Source: 0.0.0.0/0
   - Type: Custom UDP, Port: 7882, Source: 0.0.0.0/0
   - Type: Custom UDP, Port: 50000-50100, Source: 0.0.0.0/0

## Step 2: Install Docker on EC2

### For Ubuntu:
```bash
sudo apt-get update
sudo apt-get install -y docker.io docker-compose
sudo systemctl start docker
sudo systemctl enable docker
sudo usermod -aG docker $USER
# Log out and log back in for group changes to take effect
```

### For Amazon Linux 2:
```bash
sudo yum update -y
sudo yum install -y docker
sudo systemctl start docker
sudo systemctl enable docker
sudo usermod -aG docker ec2-user
# Log out and log back in for group changes to take effect
```

## Step 3: Deploy the Application

### Option A: Using the Deployment Script (Recommended)

1. **Upload files to EC2:**
   ```bash
   scp -r * ec2-user@YOUR_EC2_IP:/home/ec2-user/video-sdk-docker/
   ```

2. **SSH into your EC2 instance:**
   ```bash
   ssh ec2-user@YOUR_EC2_IP
   cd /home/ec2-user/video-sdk-docker
   ```

3. **Make the script executable and run it:**
   ```bash
   chmod +x deploy-ec2.sh
   ./deploy-ec2.sh
   ```

### Option B: Manual Deployment

1. **Set your EC2 public IP:**
   ```bash
   export EC2_PUBLIC_IP="YOUR_EC2_PUBLIC_IP"
   ```

2. **Update livekit.yaml:**
   ```bash
   sed -i "s/domain:.*/domain: $EC2_PUBLIC_IP/" livekit.yaml
   ```

3. **Start the services:**
   ```bash
   docker-compose up -d
   ```

## Step 4: Verify Deployment

1. **Check if containers are running:**
   ```bash
   docker-compose ps
   ```

2. **View logs:**
   ```bash
   docker-compose logs -f livekit
   ```

3. **Test WebSocket connection:**
   - From your local machine, test: `ws://YOUR_EC2_IP:7880`
   - Or visit: `http://YOUR_EC2_IP:7880` in a browser

## Step 5: Configure Your Client Application

Update your client application to use the EC2 WebSocket URL:

```javascript
// Example for JavaScript/TypeScript
const room = new Room({
  url: 'ws://YOUR_EC2_IP:7880',
  token: 'your-token-here'
});
```

## Configuration Details

### Environment Variables

You can customize the deployment by setting these environment variables:

- `EC2_PUBLIC_IP`: Your EC2 instance's public IP address
- `LIVEKIT_DOMAIN`: Domain or IP for LiveKit server
- `LIVEKIT_USE_EXTERNAL_IP`: Set to "true" for external IP usage

### Port Configuration

- **7880**: Main WebSocket/HTTP port
- **7881**: RTC TCP port
- **7882**: RTC UDP port
- **50000-50100**: WebRTC media port range

## Troubleshooting

### Issue: Cannot connect from outside EC2

**Solution:**
1. Check Security Group rules
2. Verify EC2 instance has a public IP
3. Check if firewall (iptables/ufw) is blocking ports

### Issue: WebRTC connections failing

**Solution:**
1. Ensure UDP ports 50000-50100 are open
2. Verify `use_external_ip: true` in livekit.yaml
3. Check that domain/IP is correctly set

### Issue: Docker permission denied

**Solution:**
```bash
sudo usermod -aG docker $USER
# Log out and log back in
```

## Production Recommendations

1. **Use a Domain Name**: Instead of IP, use a domain name with DNS pointing to your EC2 IP
2. **Enable SSL/TLS**: Configure SSL certificates for secure WebSocket (wss://)
3. **Use Load Balancer**: For high availability, use AWS Application Load Balancer
4. **Monitor Resources**: Set up CloudWatch alarms for CPU, memory, and network
5. **Backup Configuration**: Regularly backup your livekit.yaml and keys

## Security Best Practices

1. **Restrict Security Group**: Instead of 0.0.0.0/0, use specific IP ranges
2. **Rotate API Keys**: Regularly regenerate your LiveKit API keys
3. **Enable Firewall**: Use AWS Security Groups and consider additional firewall rules
4. **Use VPC**: Deploy in a VPC with proper network segmentation
5. **Enable Logging**: Monitor access logs and set up alerts

## Stopping the Service

```bash
docker-compose down
```

## Updating the Service

```bash
docker-compose pull
docker-compose up -d
```

## Support

For LiveKit-specific issues, refer to:
- [LiveKit Documentation](https://docs.livekit.io/)
- [LiveKit GitHub](https://github.com/livekit/livekit)

