package ru.blocklink.bridge;

import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.MinecraftClient;
import net.minecraft.entity.Entity;
import net.minecraft.entity.LivingEntity;
import net.minecraft.entity.vehicle.BoatEntity;
import net.minecraft.item.ItemStack;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class BlockLinkBridgeMod implements ClientModInitializer {
    private static int hitEventId = 0;

    @Override
    public void onInitializeClient() {
        Thread worker = new Thread(() -> {
            Map<Integer, Long> hitCooldowns = new HashMap<>();
            int tickDiv = 0;
            while (true) {
                try {
                    Thread.sleep(40);
                    MinecraftClient client = MinecraftClient.getInstance();
                    if (client == null) continue;
                    boolean inGameActive = (client.player != null && client.world != null && client.currentScreen == null);
                    long now = System.currentTimeMillis();
                    if (client.player != null && client.world != null) {
                        for (Entity e : client.world.getEntities()) {
                            if (e == client.player || e.squaredDistanceTo(client.player) > 3600) continue;
                            boolean hurt = (e instanceof LivingEntity le && le.hurtTime >= 8) || (e instanceof BoatEntity be && be.getDamageWobbleTicks() >= 7);
                            if (hurt && now - hitCooldowns.getOrDefault(e.getId(), 0L) > 350) {
                                hitCooldowns.put(e.getId(), now);
                                hitEventId++;
                                break;
                            }
                        }
                    }
                    tickDiv++;
                    if (tickDiv < 2) continue;
                    tickDiv = 0;
                    List<String> jsonItems = new ArrayList<>();
                    if (client.player != null) {
                        for (int i = 0; i < 36; i++) {
                            ItemStack st = client.player.getInventory().getStack(i);
                            if (!st.isEmpty()) {
                                String name = st.getName().getString().replace("\"", "'");
                                jsonItems.add("{\"slot\":" + i + ",\"name\":\"" + name + "\",\"count\":" + st.getCount() + "}");
                            }
                        }
                    }
                    String payload = "{\"inGameActive\":" + inGameActive + ",\"hitId\":" + hitEventId + ",\"items\":[" + String.join(",", jsonItems) + "]}";
                    HttpURLConnection conn = (HttpURLConnection) new URL("http://" + "127.0.0.1" + ":25599/inventory").openConnection();
                    conn.setRequestMethod("POST");
                    conn.setRequestProperty("Content-Type", "application/json");
                    conn.setConnectTimeout(200);
                    conn.setReadTimeout(200);
                    conn.setDoOutput(true);
                    try (OutputStream os = conn.getOutputStream()) { os.write(payload.getBytes(StandardCharsets.UTF_8)); }
                    conn.getResponseCode();
                    conn.disconnect();
                } catch (Exception ignored) {}
            }
        }, "BlockLink-Bridge");
        worker.setDaemon(true);
        worker.start();
    }
}