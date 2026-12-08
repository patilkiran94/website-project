pipeline {
  agent any
  environment {
    DOCKERHUB_CREDS = credentials('dockerhub-creds')
    ARGOCD_PASS = credentials('argocd-creds')
    IMAGE = "karens0094/portfolio"
    ARGOCD_SERVER = "10.51.5.134:<ARGOCD_PORT>"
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
    stage('Update manifest in Git') {
      steps {
        withCredentials([usernamePassword(credentialsId: 'github-creds', usernameVariable: 'GIT_USER', passwordVariable: 'GIT_TOKEN')]) {
          sh '''
            git config user.email "jenkins-ci@devopsbaby.local"
            git config user.name "Jenkins CI"
            sed -i "s#image: .*#image: ${IMAGE}:${BUILD_NUMBER}#" k8s/02-deployment.yaml
            git add k8s/02-deployment.yaml
            git commit -m "ci: deploy build ${BUILD_NUMBER} [skip-build]" || echo "No changes to commit"
            git push https://${GIT_USER}:${GIT_TOKEN}@github.com/patilkiran94/website-project.git HEAD:main
          '''
        }
      }
    }
    stage('Trigger ArgoCD sync') {
      steps {
        sh '''
          argocd login $ARGOCD_SERVER --username admin --password "$ARGOCD_PASS" --insecure
          argocd app sync website
          argocd app wait website --health --timeout 180
        '''
      }
    }
    stage('Smoke test') {
      steps {
        sh 'curl -sf -H "Host: devopsbaby.linkpc.net" http://10.51.6.132/website/ | grep -q "Kiran Patil"'
      }
    }
  }
  post {
    success { echo "Deployed portfolio build ${BUILD_NUMBER} via ArgoCD" }
    failure { echo "Pipeline failed — check the stage logs above" }
  }
}
