package net.mounir.orderservice;

import net.mounir.orderservice.entities.Order;
import net.mounir.orderservice.entities.ProductItem;
import net.mounir.orderservice.enums.OrderState;
import net.mounir.orderservice.repositories.OrderRepository;
import net.mounir.orderservice.repositories.ProductItemRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.context.annotation.Bean;

import java.time.LocalDate;
import java.util.Map;
import java.util.Random;
import java.util.UUID;

@SpringBootApplication
@EnableFeignClients
public class OrderServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(OrderServiceApplication.class, args);
    }

    @Bean
    CommandLineRunner commandLineRunner(OrderRepository orderRepository, ProductItemRepository productItemRepository) {
        return args -> {
            // ids and prices of the products seeded by inventory-service; no remote call at startup
            // because there is no user JWT to propagate yet
            Map<String, Double> catalog = Map.of("P01", 3200.0, "P02", 1299.0, "P03", 5400.0);
            OrderState[] states = OrderState.values();
            Random random = new Random();
            for (int i = 0; i < 5; i++) {
                Order order = orderRepository.save(Order.builder()
                        .id(UUID.randomUUID().toString())
                        .date(LocalDate.now().minusDays(random.nextInt(30)))
                        .state(states[random.nextInt(states.length)])
                        .build());
                catalog.forEach((productId, price) -> {
                    if (random.nextBoolean() || productId.equals("P01")) {
                        productItemRepository.save(ProductItem.builder()
                                .productId(productId)
                                .price(price)
                                .quantity(1 + random.nextInt(5))
                                .order(order)
                                .build());
                    }
                });
            }
        };
    }
}
