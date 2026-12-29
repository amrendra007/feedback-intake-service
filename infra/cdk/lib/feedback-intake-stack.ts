import {
  ArnFormat,
  Aws,
  CfnOutput,
  CfnParameter,
  Stack,
  type StackProps,
} from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as iam from 'aws-cdk-lib/aws-iam';
import type { Construct } from 'constructs';

export class FeedbackIntakeStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // The immutable release and existing credential are deployment inputs.
    const artifactBucket = new CfnParameter(this, 'ArtifactBucketName', {
      type: 'String',
      description: 'Existing private, encrypted S3 bucket containing the release.',
      allowedPattern: '[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]',
    });

    const artifactKey = new CfnParameter(this, 'ArtifactObjectKey', {
      type: 'String',
      description: 'Immutable Linux x86-64 release archive key, e.g. releases/<commit>.tar.gz.',
      allowedPattern: 'releases/[a-zA-Z0-9._/-]+[.]tar[.]gz',
    });

    const secretArn = new CfnParameter(this, 'OpenAiSecretArn', {
      type: 'String',
      description: 'Full ARN of an existing Secrets Manager secret containing the plain API key.',
      allowedPattern: 'arn:[a-z0-9-]+:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:[a-zA-Z0-9/_+=.@-]+',
    });

    // A public subnet provides egress without a NAT gateway. No inbound
    // traffic is allowed; an authorized user connects via SSM port forwarding.
    const vpc = new ec2.Vpc(this, 'Vpc', {
      maxAzs: 1,
      natGateways: 0,
      subnetConfiguration: [
        { name: 'Public', subnetType: ec2.SubnetType.PUBLIC, cidrMask: 24 },
      ],
    });

    const securityGroup = new ec2.SecurityGroup(this, 'AppSecurityGroup', {
      vpc,
      description: 'No inbound access; use Systems Manager port forwarding.',
      allowAllOutbound: true,
    });

    const role = new iam.Role(this, 'InstanceRole', {
      assumedBy: new iam.ServicePrincipal('ec2.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('AmazonSSMManagedInstanceCore'),
      ],
    });

    role.addToPolicy(new iam.PolicyStatement({
      actions: ['s3:GetObject'],
      resources: [
        Stack.of(this).formatArn({
          service: 's3',
          region: '',
          account: '',
          resource: artifactBucket.valueAsString,
          resourceName: artifactKey.valueAsString,
          arnFormat: ArnFormat.SLASH_RESOURCE_NAME,
        }),
      ],
    }));

    role.addToPolicy(new iam.PolicyStatement({
      actions: ['secretsmanager:GetSecretValue'],
      resources: [secretArn.valueAsString],
    }));

    // The release is built before provisioning; no source code or credentials
    // are embedded in the CloudFormation template.
    const userData = ec2.UserData.forLinux();
    userData.addCommands(
      'set -euo pipefail',
      'dnf install -y nodejs22 tar gzip',
      'command -v aws',
      'systemctl enable --now amazon-ssm-agent',
      'id feedback >/dev/null 2>&1 || useradd --system --no-create-home --home-dir /opt/feedback-intake-service --shell /sbin/nologin feedback',
      'install -d -m 0755 /opt/feedback-intake-service',
      'aws s3 cp --only-show-errors --region ' + Aws.REGION +
        ' "s3://' + artifactBucket.valueAsString + '/' + artifactKey.valueAsString +
        '" /tmp/feedback-release.tar.gz',
      'tar --no-same-owner --no-same-permissions -xzf /tmp/feedback-release.tar.gz -C /opt/feedback-intake-service',
      'chmod 0755 /opt/feedback-intake-service',
      'rm -f /tmp/feedback-release.tar.gz',
      'test -f /opt/feedback-intake-service/apps/api/dist/main.js',
      'test -f /opt/feedback-intake-service/apps/web/dist/index.html',
      'test -d /opt/feedback-intake-service/node_modules',
      "cat > /usr/local/bin/feedback-start <<'SCRIPT'",
      '#!/bin/bash',
      'set -euo pipefail',
      // Retrieve at service startup; the secret value is not written to disk.
      'OPENAI_API_KEY="$(aws secretsmanager get-secret-value --secret-id "' +
        secretArn.valueAsString + '" --region ' + Aws.REGION +
        ' --query SecretString --output text)"',
      'test -n "$OPENAI_API_KEY"',
      'export OPENAI_API_KEY',
      'exec /usr/bin/node-22 apps/api/dist/main.js',
      'SCRIPT',
      'chmod 0755 /usr/local/bin/feedback-start',
      "cat > /etc/systemd/system/feedback-intake.service <<'UNIT'",
      '[Unit]',
      'Description=Feedback Intake Service',
      'After=network-online.target',
      'Wants=network-online.target',
      '[Service]',
      'Type=simple',
      'User=feedback',
      'Group=feedback',
      'WorkingDirectory=/opt/feedback-intake-service',
      'Environment=NODE_ENV=production',
      'Environment=AI_PROVIDER=openai',
      'Environment=PORT=3000',
      'ExecStart=/usr/local/bin/feedback-start',
      'Restart=on-failure',
      'RestartSec=5',
      'NoNewPrivileges=true',
      '[Install]',
      'WantedBy=multi-user.target',
      'UNIT',
      'systemctl daemon-reload',
      'systemctl enable --now feedback-intake.service',
    );

    const instance = new ec2.Instance(this, 'AppInstance', {
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC },
      associatePublicIpAddress: true,
      securityGroup,
      role,
      instanceType: new ec2.InstanceType('t3.small'),
      machineImage: ec2.MachineImage.latestAmazonLinux2023({
        cpuType: ec2.AmazonLinuxCpuType.X86_64,
      }),
      requireImdsv2: true,
      blockDevices: [{
        deviceName: '/dev/xvda',
        volume: ec2.BlockDeviceVolume.ebs(20, {
          encrypted: true,
          volumeType: ec2.EbsDeviceVolumeType.GP3,
          deleteOnTermination: true,
        }),
      }],
      userData,
      userDataCausesReplacement: true,
    });

    new CfnOutput(this, 'InstanceId', { value: instance.instanceId });
    new CfnOutput(this, 'PortForwardingCommand', {
      value: 'aws ssm start-session --region ' + Aws.REGION +
        ' --target ' + instance.instanceId +
        ' --document-name AWS-StartPortForwardingSession --parameters ' +
        "'{\"portNumber\":[\"3000\"],\"localPortNumber\":[\"3000\"]}'",
    });
  }
}
