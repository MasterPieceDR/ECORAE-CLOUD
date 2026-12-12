#!/bin/bash
set -euo pipefail

for bucket in ecoraee-evidencias ecoraee-contenidos; do
  if ! awslocal s3api head-bucket --bucket "$bucket" >/dev/null 2>&1; then
    awslocal s3api create-bucket --bucket "$bucket" >/dev/null
  fi
  awslocal s3api put-public-access-block --bucket "$bucket" --public-access-block-configuration \
    'BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true'
  awslocal s3api put-bucket-cors --bucket "$bucket" --cors-configuration \
    '{"CORSRules":[{"AllowedOrigins":["http://localhost:8080","http://localhost:18080","http://localhost:8090"],"AllowedMethods":["PUT","GET","HEAD"],"AllowedHeaders":["Content-Type"],"ExposeHeaders":["ETag"],"MaxAgeSeconds":300}]}'
done

topic=$(awslocal sns create-topic --name ecoraee-transferencias --query TopicArn --output text)
dlq=$(awslocal sqs create-queue --queue-name ecoraee-trazabilidad-dlq --query QueueUrl --output text)
dlq_arn=$(awslocal sqs get-queue-attributes --queue-url "$dlq" --attribute-names QueueArn --query Attributes.QueueArn --output text)
cola=$(awslocal sqs create-queue --queue-name ecoraee-trazabilidad --attributes "{\"RedrivePolicy\":\"{\\\"deadLetterTargetArn\\\":\\\"$dlq_arn\\\",\\\"maxReceiveCount\\\":\\\"3\\\"}\"}" --query QueueUrl --output text)
cola_arn=$(awslocal sqs get-queue-attributes --queue-url "$cola" --attribute-names QueueArn --query Attributes.QueueArn --output text)
awslocal sqs set-queue-attributes --queue-url "$cola" --attributes "{\"Policy\":\"{\\\"Version\\\":\\\"2012-10-17\\\",\\\"Statement\\\":[{\\\"Effect\\\":\\\"Allow\\\",\\\"Principal\\\":{\\\"Service\\\":\\\"sns.amazonaws.com\\\"},\\\"Action\\\":\\\"sqs:SendMessage\\\",\\\"Resource\\\":\\\"$cola_arn\\\",\\\"Condition\\\":{\\\"ArnEquals\\\":{\\\"aws:SourceArn\\\":\\\"$topic\\\"}}}]}\"}"
sub=$(awslocal sns subscribe --topic-arn "$topic" --protocol sqs --notification-endpoint "$cola_arn" --attributes RawMessageDelivery=true --query SubscriptionArn --output text)
