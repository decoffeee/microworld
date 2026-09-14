export interface ModuleSecurityProps {
  /**
   * Nothing.
   *
   * `/security` is about **the caller**, always — it reads the session rather
   * than an id from the route, so there is nothing a parent could pass it. The
   * interface exists because the file a component's props belong in should exist
   * before it has some.
   */
  _?: never;
}
