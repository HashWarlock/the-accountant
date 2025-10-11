# Production Deployment Guide

## Overview

This guide covers deploying The Accountant to production with Intel TDX TEE, PostgreSQL, and full attestation support.

## Prerequisites

### Hardware Requirements

- **CPU**: Intel Xeon with TDX support (4th Gen or newer)
- **Memory**: Minimum 4GB RAM (8GB recommended)
- **Storage**: 20GB SSD (for database and logs)
- **Network**: Public IP or load balancer for HTTPS access

### Software Requirements

- **Operating System**: Linux with TDX kernel support
  - Ubuntu 22.04 LTS with TDX patches, or
  - Phala Cloud CVM (pre-configured), or
  - Azure DCsv3 VMs with confidential computing

- **Container Runtime**: Docker 24+ or containerd
- **Database**: PostgreSQL 16+ (managed or self-hosted)
- **TLS Certificates**: Valid SSL certificate for HTTPS

### Cloud Provider Options

| Provider | Instance Type | TDX Support | Managed DB | Estimated Cost |
|----------|--------------|-------------|------------|----------------|
| **Phala Cloud CVM** | Standard TEE | ✅ Native | ❌ Self-hosted | ~$50/month |
| **Azure** | DCsv3 series | ✅ Native | ✅ Azure Database | ~$200/month |
| **AWS** | (Future) | ⏳ Coming | ✅ RDS | TBD |
| **GCP** | N2D confidential | ⚠️ AMD SEV | ✅ Cloud SQL | ~$150/month |

## Architecture Overview

```mermaid
graph TB
    Client[Clients] --> LB[Load Balancer<br/>HTTPS]
    LB --> Web1[The Accountant<br/>Container 1]
    LB --> Web2[The Accountant<br/>Container 2]

    Web1 --> DB[(PostgreSQL<br/>Primary)]
    Web2 --> DB

    Web1 -.-> DBR[(PostgreSQL<br/>Read Replica)]
    Web2 -.-> DBR

    Web1 --> Socket1[/var/run/dstack.sock]
    Web2 --> Socket2[/var/run/dstack.sock]

    Socket1 --> TEE1[Intel TDX TEE<br/>Instance 1]
    Socket2 --> TEE2[Intel TDX TEE<br/>Instance 2]

    Web1 -.-> Phala[Phala Cloud API]
    Web2 -.-> Phala

    Phala -.-> T16z[t16z Blockchain]

    style TEE1 fill:#90EE90,stroke:#333,stroke-width:4px
    style TEE2 fill:#90EE90,stroke:#333,stroke-width:4px
    style DB fill:#FFE4B5,stroke:#333,stroke-width:2px
    style LB fill:#87CEEB,stroke:#333,stroke-width:2px
```

## Deployment Steps

### Step 1: Database Setup

#### Option A: Managed PostgreSQL (Recommended)

**Azure Database for PostgreSQL**:
```bash
# Create resource group
az group create --name accountant-prod --location eastus

# Create PostgreSQL server
az postgres flexible-server create \
  --name accountant-db-prod \
  --resource-group accountant-prod \
  --location eastus \
  --admin-user dbadmin \
  --admin-password <SECURE_PASSWORD> \
  --sku-name Standard_D2ds_v4 \
  --version 16 \
  --storage-size 32 \
  --backup-retention 7 \
  --geo-redundant-backup Enabled

# Create database
az postgres flexible-server db create \
  --resource-group accountant-prod \
  --server-name accountant-db-prod \
  --database-name accountant

# Configure firewall (allow TEE instances)
az postgres flexible-server firewall-rule create \
  --resource-group accountant-prod \
  --name accountant-db-prod \
  --rule-name allow-tee-instances \
  --start-ip-address <TEE_INSTANCE_IP> \
  --end-ip-address <TEE_INSTANCE_IP>
```

#### Option B: Self-Hosted PostgreSQL

```bash
# Install PostgreSQL 16
sudo apt update
sudo apt install -y postgresql-16 postgresql-contrib-16

# Create database and user
sudo -u postgres psql <<EOF
CREATE DATABASE accountant_prod;
CREATE USER accountant WITH ENCRYPTED PASSWORD '<SECURE_PASSWORD>';
GRANT ALL PRIVILEGES ON DATABASE accountant_prod TO accountant;
ALTER DATABASE accountant_prod OWNER TO accountant;
EOF

# Configure pg_hba.conf for remote access
sudo nano /etc/postgresql/16/main/pg_hba.conf
# Add: host accountant_prod accountant <TEE_SUBNET>/24 scram-sha-256

# Configure postgresql.conf
sudo nano /etc/postgresql/16/main/postgresql.conf
# Set: listen_addresses = '*'
# Set: max_connections = 100
# Set: shared_buffers = 256MB

# Restart PostgreSQL
sudo systemctl restart postgresql
```

### Step 2: Environment Configuration

Create `.env.production`:

```bash
# Database
DATABASE_URL="postgresql://accountant:<PASSWORD>@<DB_HOST>:5432/accountant_prod?schema=public"

# Application Namespace (CRITICAL!)
APP_NAMESPACE="the-accountant-prod-v1"

# TEE Socket
DSTACK_SOCKET_PATH="/var/run/dstack.sock"

# Attestation Upload
ENABLE_ATTESTATION_UPLOAD=true
PHALA_CLOUD_API_URL="https://cloud-api.phala.network/api/v1"
ATTESTATION_UPLOAD_TIMEOUT=30000

# Security
NODE_ENV="production"
EXPOSE_INFO=false  # Hide sensitive info in /api/health

# Performance
PORT=3000
```

**⚠️ Security Checklist for .env.production**:
- [ ] Use strong database password (20+ characters, mixed case, numbers, symbols)
- [ ] Set unique `APP_NAMESPACE` (different from staging/dev)
- [ ] Set `EXPOSE_INFO=false` to hide internal details
- [ ] Never commit .env.production to git
- [ ] Store in secrets manager (AWS Secrets Manager, Azure Key Vault, etc.)

### Step 3: Database Migration

```bash
# Pull the latest image
docker pull hashwarlock/theaccountant:v1.7.4

# Run migration (one-time)
docker run --rm \
  --env-file .env.production \
  hashwarlock/theaccountant:v1.7.4 \
  npx prisma migrate deploy

# Verify migration
docker run --rm \
  --env-file .env.production \
  hashwarlock/theaccountant:v1.7.4 \
  npx prisma migrate status
```

### Step 4: Container Deployment

#### Option A: Docker Compose (Single Instance)

Create `docker-compose.production.yml`:

```yaml
version: '3.8'

services:
  app:
    image: hashwarlock/theaccountant:v1.7.4
    container_name: accountant-prod
    restart: unless-stopped

    ports:
      - "127.0.0.1:3000:3000"  # Bind to localhost only

    volumes:
      # Mount TEE socket (READ-ONLY)
      - /var/run/dstack.sock:/var/run/dstack.sock:ro
      # Mount cache directory (writable)
      - nextjs-cache:/app/.next/cache

    env_file:
      - .env.production

    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/api/health"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 30s

    security_opt:
      - no-new-privileges:true

    cap_drop:
      - ALL

    cap_add:
      - CHOWN
      - SETUID
      - SETGID

    read_only: false  # Allow migrations and cache writes

    tmpfs:
      - /tmp

    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"

volumes:
  nextjs-cache:
```

Deploy:
```bash
docker-compose -f docker-compose.production.yml up -d

# Check logs
docker-compose -f docker-compose.production.yml logs -f

# Check health
curl http://localhost:3000/api/health
```

#### Option B: Kubernetes (Multi-Instance)

Create `k8s/deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: accountant-prod
  namespace: production
spec:
  replicas: 2
  selector:
    matchLabels:
      app: accountant
  template:
    metadata:
      labels:
        app: accountant
    spec:
      containers:
      - name: accountant
        image: hashwarlock/theaccountant:v1.7.4
        ports:
        - containerPort: 3000
          name: http

        env:
        - name: NODE_ENV
          value: "production"
        - name: APP_NAMESPACE
          value: "the-accountant-prod-v1"
        - name: ENABLE_ATTESTATION_UPLOAD
          value: "true"

        envFrom:
        - secretRef:
            name: accountant-secrets

        volumeMounts:
        - name: dstack-socket
          mountPath: /var/run/dstack.sock
          readOnly: true
        - name: cache
          mountPath: /app/.next/cache

        livenessProbe:
          httpGet:
            path: /api/health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10

        readinessProbe:
          httpGet:
            path: /api/health
            port: 3000
          initialDelaySeconds: 10
          periodSeconds: 5

        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "2Gi"
            cpu: "1000m"

        securityContext:
          runAsNonRoot: true
          runAsUser: 1000
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: false
          capabilities:
            drop: ["ALL"]
            add: ["CHOWN", "SETUID", "SETGID"]

      volumes:
      - name: dstack-socket
        hostPath:
          path: /var/run/dstack.sock
          type: Socket
      - name: cache
        emptyDir: {}

---
apiVersion: v1
kind: Service
metadata:
  name: accountant-service
  namespace: production
spec:
  selector:
    app: accountant
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3000
  type: ClusterIP

---
apiVersion: v1
kind: Secret
metadata:
  name: accountant-secrets
  namespace: production
type: Opaque
stringData:
  DATABASE_URL: "postgresql://accountant:<PASSWORD>@<DB_HOST>:5432/accountant_prod"
  DSTACK_SOCKET_PATH: "/var/run/dstack.sock"
```

Deploy:
```bash
# Create namespace
kubectl create namespace production

# Create secrets
kubectl create secret generic accountant-secrets \
  --from-env-file=.env.production \
  --namespace=production

# Deploy
kubectl apply -f k8s/deployment.yaml

# Check status
kubectl get pods -n production
kubectl logs -f deployment/accountant-prod -n production

# Check health
kubectl port-forward svc/accountant-service 3000:80 -n production
curl http://localhost:3000/api/health
```

### Step 5: Reverse Proxy (HTTPS)

#### Nginx Configuration

Create `/etc/nginx/sites-available/accountant-prod`:

```nginx
upstream accountant_backend {
    least_conn;
    server 127.0.0.1:3000 max_fails=3 fail_timeout=30s;
    # Add more instances if load-balanced:
    # server 127.0.0.1:3001 max_fails=3 fail_timeout=30s;
}

# Rate limiting
limit_req_zone $binary_remote_addr zone=accountant_api:10m rate=10r/s;
limit_req_zone $binary_remote_addr zone=accountant_signup:10m rate=1r/m;

server {
    listen 80;
    server_name accountant.yourdomain.com;

    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name accountant.yourdomain.com;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/accountant.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/accountant.yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # Security Headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Logging
    access_log /var/log/nginx/accountant-access.log;
    error_log /var/log/nginx/accountant-error.log;

    # API endpoints with rate limiting
    location /api/signup {
        limit_req zone=accountant_signup burst=2 nodelay;
        proxy_pass http://accountant_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    location /api/ {
        limit_req zone=accountant_api burst=20 nodelay;
        proxy_pass http://accountant_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Static files (if any)
    location /_next/static/ {
        proxy_pass http://accountant_backend;
        proxy_cache_valid 200 60m;
        add_header Cache-Control "public, immutable";
    }

    # Health check (bypass rate limiting)
    location /api/health {
        proxy_pass http://accountant_backend;
        access_log off;
    }
}
```

Enable and test:
```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/accountant-prod /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx

# Get SSL certificate (Let's Encrypt)
sudo certbot --nginx -d accountant.yourdomain.com
```

### Step 6: Monitoring and Alerting

#### Prometheus Metrics (Future Enhancement)

```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'accountant'
    static_configs:
      - targets: ['localhost:3000']
    metrics_path: '/api/metrics'  # TODO: Implement
```

#### Health Check Monitoring

```bash
# Add to cron: */5 * * * *
#!/bin/bash
HEALTH_URL="https://accountant.yourdomain.com/api/health"
RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" $HEALTH_URL)

if [ "$RESPONSE" != "200" ]; then
  echo "Health check failed: HTTP $RESPONSE" | mail -s "Accountant Health Alert" ops@yourdomain.com
fi
```

#### Log Aggregation

**Using Loki + Grafana**:
```yaml
# docker-compose.logging.yml
version: '3.8'

services:
  loki:
    image: grafana/loki:latest
    ports:
      - "3100:3100"
    command: -config.file=/etc/loki/local-config.yaml

  promtail:
    image: grafana/promtail:latest
    volumes:
      - /var/log:/var/log
    command: -config.file=/etc/promtail/config.yml

  grafana:
    image: grafana/grafana:latest
    ports:
      - "3001:3000"
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=<SECURE_PASSWORD>
```

### Step 7: Backup and Recovery

#### Database Backup

```bash
# Daily backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/postgres"
DB_NAME="accountant_prod"

# Create backup
pg_dump -h <DB_HOST> -U accountant -d $DB_NAME | gzip > $BACKUP_DIR/backup_$DATE.sql.gz

# Retain last 30 days
find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +30 -delete

# Upload to S3 (optional)
aws s3 cp $BACKUP_DIR/backup_$DATE.sql.gz s3://accountant-backups/
```

Add to cron:
```bash
0 2 * * * /usr/local/bin/postgres-backup.sh
```

#### Configuration Backup

```bash
# Backup environment variables and configs
tar -czf config-backup-$(date +%Y%m%d).tar.gz \
  .env.production \
  docker-compose.production.yml \
  /etc/nginx/sites-available/accountant-prod
```

#### Disaster Recovery Procedure

1. **Database Recovery**:
   ```bash
   gunzip < backup_20241012_020000.sql.gz | psql -h <DB_HOST> -U accountant -d accountant_prod
   ```

2. **Verify APP_NAMESPACE**:
   ```bash
   grep APP_NAMESPACE .env.production
   # Must match original namespace!
   ```

3. **Redeploy Containers**:
   ```bash
   docker-compose -f docker-compose.production.yml up -d
   ```

4. **Verify Health**:
   ```bash
   curl https://accountant.yourdomain.com/api/health
   ```

## Security Hardening

### Firewall Rules

```bash
# Allow only necessary ports
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP (redirect to HTTPS)
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
```

### SSH Hardening

```bash
# /etc/ssh/sshd_config
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
AllowUsers deployuser
```

### Fail2Ban

```bash
sudo apt install fail2ban

# /etc/fail2ban/jail.local
[sshd]
enabled = true
maxretry = 3
bantime = 3600

[nginx-req-limit]
enabled = true
filter = nginx-req-limit
logpath = /var/log/nginx/*error.log
maxretry = 5
bantime = 600
```

## Performance Tuning

### Database Optimization

```sql
-- Add indexes for common queries
CREATE INDEX idx_auditlog_userid_created ON "AuditLog" ("userId", "createdAt");
CREATE INDEX idx_auditlog_operation ON "AuditLog" ("operation");

-- Vacuum and analyze
VACUUM ANALYZE;
```

### Connection Pooling

Update `DATABASE_URL`:
```bash
DATABASE_URL="postgresql://accountant:<PASSWORD>@<DB_HOST>:5432/accountant_prod?schema=public&connection_limit=20&pool_timeout=10"
```

### Node.js Performance

```bash
# In docker-compose.yml or Kubernetes
NODE_OPTIONS="--max-old-space-size=2048"
```

## Troubleshooting

### Issue: TEE Socket Not Found

```bash
# Check if dstack is running
sudo systemctl status dstack

# Check socket permissions
ls -l /var/run/dstack.sock

# Check Docker mount
docker inspect accountant-prod | grep dstack.sock
```

### Issue: Database Connection Failed

```bash
# Test database connection
psql -h <DB_HOST> -U accountant -d accountant_prod

# Check firewall rules
sudo ufw status

# Check PostgreSQL logs
sudo journalctl -u postgresql -f
```

### Issue: High Latency

```bash
# Check attestation upload time
grep "Attestation upload" /var/log/nginx/accountant-access.log

# Disable attestation upload temporarily
# In .env.production: ENABLE_ATTESTATION_UPLOAD=false
```

## Checklist

### Pre-Deployment
- [ ] Database created and migrations run
- [ ] .env.production configured with unique APP_NAMESPACE
- [ ] TLS certificate obtained
- [ ] Firewall rules configured
- [ ] Backup scripts tested

### Post-Deployment
- [ ] Health check returns 200 OK
- [ ] Test user signup works
- [ ] Test message signing works
- [ ] Attestation upload to Phala Cloud succeeds
- [ ] View attestation on t16z Explorer
- [ ] Monitoring and alerting configured
- [ ] Backup verification successful

---

*Last Updated: 2024-10-12*
