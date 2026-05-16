# Subdomain Setup Guide for LiveKit on EC2

This guide explains how to configure your LiveKit server to use a subdomain instead of an IP address. Using a subdomain enables secure WebSocket connections (wss://) with SSL/TLS.

## Benefits of Using Subdomain

1. **Secure Connections**: Enable SSL/TLS for `wss://` connections
2. **Better for Production**: More professional and maintainable
3. **Easier Management**: Change IP without updating clients
4. **SSL Certificates**: Can use Let's Encrypt or other certificate authorities

## Step 1: Configure DNS

Point your subdomain to your EC2 instance's public IP address.

### Example DNS Configuration

If your subdomain is `livekit.example.com` and your EC2 IP is `54.123.45.67`:

**A Record:**
```
Type: A
Name: livekit (or livekit.example.com)
Value: 54.123.45.67
TTL: 300 (or your preference)
```

### Using Route 53 (AWS)

1. Go to Route 53 → Hosted Zones
2. Select your domain
3. Create Record:
   - Record name: `livekit`
   - Record type: `A`
   - Value: Your EC2 public IP
   - TTL: 300

### Using Other DNS Providers

The process is similar - create an A record pointing your subdomain to the EC2 IP address.

## Step 2: Deploy with Subdomain

### Option A: Using Environment Variable

```bash
export SUBDOMAIN="livekit.example.com"
./deploy-ec2.sh
```

### Option B: Interactive Script

```bash
./deploy-ec2.sh
# When prompted, choose option 2 and enter your subdomain
```

### Option C: Manual Configuration

1. **Set environment variable:**
   ```bash
   export LIVEKIT_DOMAIN="livekit.example.com"
   ```

2. **Update livekit.yaml:**
   ```bash
   sed -i "s/domain:.*/domain: livekit.example.com/" livekit.yaml
   ```

3. **Start services:**
   ```bash
   docker-compose up -d
   ```

## Step 3: Configure SSL/TLS (Recommended)

For secure WebSocket connections (`wss://`), you need SSL certificates.

### Option A: Using LiveKit with SSL Certificates

1. **Obtain SSL certificates** (using Let's Encrypt):
   ```bash
   # Install certbot
   sudo apt-get update
   sudo apt-get install certbot
   
   # Get certificate
   sudo certbot certonly --standalone -d livekit.example.com
   ```

2. **Update livekit.yaml:**
   ```yaml
   tls:
     cert_file: "/etc/letsencrypt/live/livekit.example.com/fullchain.pem"
     key_file: "/etc/letsencrypt/live/livekit.example.com/privkey.pem"
   ```

3. **Mount certificates in docker-compose.yml:**
   ```yaml
   volumes:
     - ./livekit.yaml:/etc/livekit.yaml
     - /etc/letsencrypt:/etc/letsencrypt:ro
   ```

4. **Update port to 443** (or keep 7880):
   ```yaml
   port: 7880  # or 443 for standard HTTPS
   ```

### Option B: Using Nginx Reverse Proxy (Recommended for Production)

This is the recommended approach for production deployments.

1. **Install Nginx:**
   ```bash
   sudo apt-get install nginx
   ```

2. **Get SSL certificate:**
   ```bash
   sudo certbot --nginx -d livekit.example.com
   ```

3. **Configure Nginx** (`/etc/nginx/sites-available/livekit`):
   ```nginx
   server {
       listen 443 ssl http2;
       server_name livekit.example.com;

       ssl_certificate /etc/letsencrypt/live/livekit.example.com/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/livekit.example.com/privkey.pem;

       location / {
           proxy_pass http://localhost:7880;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection "upgrade";
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }

   server {
       listen 80;
       server_name livekit.example.com;
       return 301 https://$server_name$request_uri;
   }
   ```

4. **Enable and restart Nginx:**
   ```bash
   sudo ln -s /etc/nginx/sites-available/livekit /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl restart nginx
   ```

5. **Update livekit.yaml domain:**
   ```yaml
   domain: livekit.example.com
   ```

## Step 4: Update Client Application

### With Subdomain (HTTP - ws://)
```javascript
const room = new Room({
  url: 'ws://livekit.example.com:7880',
  token: 'your-token'
});
```

### With Subdomain and SSL (HTTPS - wss://)
```javascript
const room = new Room({
  url: 'wss://livekit.example.com:7880',  // or :443 if using standard HTTPS
  token: 'your-token'
});
```

## Verification

1. **Test DNS resolution:**
   ```bash
   nslookup livekit.example.com
   # Should return your EC2 IP address
   ```

2. **Test WebSocket connection:**
   ```bash
   # For ws://
   curl -i -N -H "Connection: Upgrade" -H "Upgrade: websocket" \
        http://livekit.example.com:7880
   
   # For wss://
   curl -i -N -H "Connection: Upgrade" -H "Upgrade: websocket" \
        https://livekit.example.com:7880
   ```

3. **Check from browser:**
   - Open: `https://livekit.example.com:7880` (or `http://` if no SSL)
   - Should see LiveKit server response

## Troubleshooting

### Issue: DNS not resolving

**Solution:**
- Wait a few minutes for DNS propagation (can take up to 48 hours, usually much faster)
- Verify DNS record is correct: `dig livekit.example.com`
- Check if DNS provider has propagated the record

### Issue: SSL certificate errors

**Solution:**
- Ensure certificate is valid and not expired
- Verify certificate matches the domain name
- Check certificate file paths in livekit.yaml
- For Let's Encrypt, ensure auto-renewal is set up

### Issue: Connection refused

**Solution:**
- Verify EC2 Security Group allows port 7880 (or 443 if using HTTPS)
- Check if LiveKit container is running: `docker-compose ps`
- Verify domain resolves to correct IP: `nslookup livekit.example.com`

### Issue: WebSocket upgrade fails

**Solution:**
- Ensure reverse proxy (if using) properly forwards WebSocket headers
- Check LiveKit logs: `docker-compose logs livekit`
- Verify domain in livekit.yaml matches your subdomain

## Quick Reference

### Deploy with subdomain:
```bash
export SUBDOMAIN="livekit.example.com"
./deploy-ec2.sh
```

### Client connection URL:
```
wss://livekit.example.com:7880
```

### Update domain manually:
```bash
export LIVEKIT_DOMAIN="livekit.example.com"
docker-compose up -d
```

## Security Best Practices

1. **Always use SSL/TLS in production** - Use `wss://` instead of `ws://`
2. **Keep certificates updated** - Set up auto-renewal for Let's Encrypt
3. **Use strong API keys** - Rotate LiveKit API keys regularly
4. **Restrict Security Groups** - Only allow necessary IP ranges
5. **Monitor logs** - Set up CloudWatch or similar for monitoring

