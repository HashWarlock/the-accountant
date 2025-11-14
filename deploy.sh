#!/bin/bash

# Build and deploy The Accountant to Phala Cloud

VERSION="v1.8.2"
IMAGE_NAME="marvintong/the-accountant"

echo "🚀 Building The Accountant ${VERSION} for Phala Cloud deployment..."

# Build the image with proper platform
docker build --platform=linux/amd64 -t ${IMAGE_NAME}:${VERSION} -t ${IMAGE_NAME}:latest .

if [ $? -eq 0 ]; then
    echo "✅ Docker image built successfully"

    echo "📤 Pushing image to Docker Hub..."
    docker push ${IMAGE_NAME}:${VERSION}
    docker push ${IMAGE_NAME}:latest

    if [ $? -eq 0 ]; then
        echo "✅ Image pushed successfully"
        echo "🎉 Images pushed:"
        echo "  - ${IMAGE_NAME}:${VERSION}"
        echo "  - ${IMAGE_NAME}:latest"
        echo ""
        echo "📝 Deploy to Phala Cloud with:"
        echo "  phala app deploy --image=${IMAGE_NAME}:${VERSION} --compose=working-compose.yml"
    else
        echo "❌ Failed to push image"
        exit 1
    fi
else
    echo "❌ Failed to build image"
    exit 1
fi