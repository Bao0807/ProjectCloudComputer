import { GraduationCap } from 'lucide-react';
import { APP_CONFIG } from '../../constants';

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="row">
          <GraduationCap size={18} color="#0369a1" />
          <strong style={{ color: '#0f172a' }}>{APP_CONFIG.APP_NAME} Mini LMS</strong>
          <span>· Online Learning System with Lecture Video Storage</span>
        </div>
        <div className="row text-xs">
          <span>Spring Boot</span>
          <span>·</span>
          <span>React</span>
          <span>·</span>
          <span>AWS Elastic Beanstalk · RDS · S3 · DynamoDB</span>
        </div>
      </div>
    </footer>
  );
}
