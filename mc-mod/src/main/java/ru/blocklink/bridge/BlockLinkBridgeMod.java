package ru.blocklink.bridge;

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.minecraft.client.MinecraftClient;
import net.minecraft.item.ItemStack;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

public class BlockLinkBridgeMod implements ClientModInitializer {
    private int ticks = 0;

    @Override
    public void onInitializeClient() {
        ClientTickEvents.END_CLIENT_TICK.register(client -> {
            if (client.player == null) return;
            ticks++;
            if (ticks < 10) return; // каждые 2 секунды
            ticks = 0;
            sendInventory(client);
        });
    }

    private void sendInventory(MinecraftClient client) {
        try {
            List<String> jsonItems = new ArrayList<>();
            for (int i = 0; i < client.player.getInventory().size(); i++) {
                ItemStack stack = client.player.getInventory().getStack(i);
                if (stack.isEmpty()) continue;
                String rawName = stack.getName().getString().replace("\"", "\\\"");
                String label = stack.getCount() > 1 ? rawName + " x" + stack.getCount() : rawName;
                String rarity = stack.hasEnchantments()
                    ? "text-purple-300 border-purple-500/40"
                    : "text-zinc-200 border-zinc-700";
                jsonItems.add("{\"name\":\"" + label + "\",\"rarity\":\"" + rarity + "\"}");
            }
            boolean inGameActive = (client.player != null && client.currentScreen == null); String payload = "{\"inGameActive\":" + inGameActive + ",\"items\":[" + String.join(",", jsonItems) + "]}";
            new Thread(() -> {
                try {
                    URL url = new URL("http://127.0.0.1:25599/inventory");
                    HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                    conn.setRequestMethod("POST");
                    conn.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
                    conn.setConnectTimeout(800);
                    conn.setReadTimeout(800);
                    conn.setDoOutput(true);
                    try (OutputStream os = conn.getOutputStream()) {
                        os.write(payload.getBytes(StandardCharsets.UTF_8));
                    }
                    conn.getResponseCode();
                    conn.disconnect();
                } catch (Exception ignored) {}
            }).start();
        } catch (Exception ignored) {}
    }
}
