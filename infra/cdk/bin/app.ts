import { App } from 'aws-cdk-lib';
import { FeedbackIntakeStack } from '../lib/feedback-intake-stack';

const app = new App();

// Keep synthesis environment-agnostic: no account, region or AWS lookups.
new FeedbackIntakeStack(app, 'FeedbackIntakeStack');
