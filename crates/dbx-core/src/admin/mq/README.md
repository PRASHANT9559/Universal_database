# Message Queue Admin Module

Rust implementation of the Apache Pulsar administration API.

## Module structure

```
mq/
├── mod.rs              - MqAdminRegistry registry
├── types.rs            - Type definitions
├── auth.rs             - Authentication (OAuth2 cache)
├── config.rs           - Configuration parsing
├── port.rs             - MessageQueueAdmin trait
├── service.rs          - Service-layer functions
└── adapters/
    ├── pulsar.rs       - Pulsar implementation
    ├── kafka.rs        - Kafka implementation (Java agent)
    ├── rabbitmq.rs     - RabbitMQ implementation (Go native agent)
    ├── rocketmq.rs     - RocketMQ implementation (Go native agent)
    └── pulsar_version.rs - Version detection
```

## Core trait

```rust
#[async_trait]
pub trait MessageQueueAdmin: Send + Sync {
    async fn list_tenants(&self) -> Result<Vec<TenantInfo>, String>;
    async fn list_namespaces(&self, tenant: &str) -> Result<Vec<NamespaceInfo>, String>;
    async fn list_topics(&self, ns: &NamespaceRef, opts: ListTopicsOpts) -> Result<Vec<TopicInfo>, String>;
    // ... 45 more methods
}
```

## Usage example

```rust
// AppState rewrites the admin URL to a local forwarding endpoint when an SSH/proxy transport layer is present.
let config = state.mq_admin_config_for_connection(&connection.id, &connection).await?;

let adapter = state.mq_registry.get_or_build_config(&connection.id, config).await?;
let tenants = adapter.list_tenants().await?;
```

Application code should generally reuse the `mq_*_core` functions in `service.rs`; access `MqAdminRegistry` only when directly composing lower-level capabilities.

## Feature Flag

```toml
[features]
default = ["mq-admin"]
mq-admin = []
```

## Documentation

For full documentation, see `docs/mq-index.md`.
