CREATE TABLE IF NOT EXISTS urls (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  original_url  TEXT            NOT NULL,
  short_code    VARCHAR(20)     NOT NULL,
  click_count   INT UNSIGNED    NOT NULL DEFAULT 0,
  created_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at    TIMESTAMP       NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_urls_short_code (short_code)
);

CREATE TABLE IF NOT EXISTS url_clicks (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  url_id      BIGINT UNSIGNED NOT NULL,
  clicked_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_url_clicks_url_time (url_id, clicked_at),
  CONSTRAINT fk_url_clicks_url FOREIGN KEY (url_id) REFERENCES urls (id) ON DELETE CASCADE
);
