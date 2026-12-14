/**
 * @app/contracts - the shared "language" of the platform.
 *
 * Every app imports from here with the path alias `@app/contracts` (defined in
 * tsconfig.json "paths"; Nest's monorepo libraries use the `@app/` prefix by
 * convention). It contains only data definitions: service names, enums,
 * resource shapes, event and message-pattern names, and DTO classes. It must
 * never depend on @app/common or on any app.
 */
export * from './services';
export * from './enums';
export * from './models';
export * from './events';
export * from './event-subscriptions';
export * from './patterns';
export * from './dto';
