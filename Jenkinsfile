pipeline {
  agent any
  environment {
    DOCKERHUB_CREDS = credentials('dockerhub-creds')
    IMAGE = "karens0094/portfolio"
  }
  stages {
    stage('Checkout') {
      steps { checkout scm }
    }
    stage('Build image') {
      steps {
        sh 'docker build -t $IMAGE:${BUILD_NUMBER} ./site'
      }
    }
    stage('Scan image') {
      steps {
        sh 'trivy image --severity HIGH,CRITICAL --exit-code 0 --format table $IMAGE:${BUILD_NUMBER} | tee trivy-report.txt'
      }
      post {
        always {
          archiveArtifacts artifacts: 'trivy-report.txt', allowEmptyArchive: true
        }
      }
    }
    stage('Push image') {
      steps {
        sh 'echo $DOCKERHUB_CREDS_PSW | docker login -u $DOCKERHUB_CREDS_USR --password-stdin'
        sh 'docker push $IMAGE:${BUILD_NUMBER}'
      }
    }
    stage('Deploy') {
      steps {
        sh 'kubectl set image deploy/website website=$IMAGE:${BUILD_NUMBER} -n website'
        sh 'kubectl rollout status deploy/website -n website --timeout=120s'
      }
    }
    stage('Smoke test') {
      steps {
        sh 'curl -sf -H "Host: devopsbaby.linkpc.net" http://10.51.6.132/website/ | grep -q "Kiran Patil"'
      }
    }
  }
  post {
    success { echo "Deployed portfolio build ${BUILD_NUMBER}" }
    failure { echo "Pipeline failed — check the stage logs above" }
  }
}
